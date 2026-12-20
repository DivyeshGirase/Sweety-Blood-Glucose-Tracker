const { query, getClient } = require('../config/db');
const AppError = require('../utils/AppError');
const {
  MAX_READINGS_PER_DAY,
  TIME_SLOT_ORDER_SQL,
  formatDuplicateSlotMessage,
} = require('../utils/constants');
const { isFutureDate } = require('../utils/dateUtils');

const READING_COLUMNS = 'id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at';

async function acquireUserDateLocks(client, userId, dates) {
  const uniqueSortedDates = [...new Set(dates)].sort();
  for (const dateStr of uniqueSortedDates) {
    // Transaction-scoped advisory lock serializes concurrent writes per (user, date)
    // even when zero rows currently exist for that day.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`${userId}:${dateStr}`]);
  }
}

function groupReadingsByDay(readings) {
  const groupsMap = new Map();

  for (const reading of readings) {
    const key = reading.reading_date;
    if (!groupsMap.has(key)) {
      groupsMap.set(key, []);
    }
    groupsMap.get(key).push(reading);
  }

  return Array.from(groupsMap.entries()).map(([date, items]) => ({
    date,
    count: items.length,
    readings: items,
  }));
}

async function createReading(userId, { reading_date, time_slot, glucose_value, client_today }) {
  if (isFutureDate(reading_date, client_today)) {
    throw new AppError('Date cannot be in the future.', 400);
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');
    await acquireUserDateLocks(client, userId, [reading_date]);

    const countResult = await client.query(
      `SELECT COUNT(*)::int AS total
       FROM readings
       WHERE user_id = $1 AND reading_date = $2`,
      [userId, reading_date]
    );

    if (countResult.rows[0].total >= MAX_READINGS_PER_DAY) {
      throw new AppError('You can add only 4 readings per day.', 409);
    }

    const duplicateCheck = await client.query(
      `SELECT id FROM readings
       WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3`,
      [userId, reading_date, time_slot]
    );

    if (duplicateCheck.rowCount > 0) {
      throw new AppError(formatDuplicateSlotMessage(time_slot), 409);
    }

    const insertResult = await client.query(
      `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
       VALUES ($1, $2, $3, $4)
       RETURNING ${READING_COLUMNS}`,
      [userId, reading_date, time_slot, glucose_value]
    );

    await client.query('COMMIT');
    return insertResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError(formatDuplicateSlotMessage(time_slot), 409);
    }
    throw err;
  } finally {
    client.release();
  }
}

async function getReadings(userId, filters = {}) {
  const { date, startDate, endDate, time_slot } = filters;
  const conditions = ['user_id = $1'];
  const params = [userId];

  if (date) {
    params.push(date);
    conditions.push(`reading_date = $${params.length}`);
  } else {
    if (startDate) {
      params.push(startDate);
      conditions.push(`reading_date >= $${params.length}`);
    }
    if (endDate) {
      params.push(endDate);
      conditions.push(`reading_date <= $${params.length}`);
    }
  }

  if (time_slot) {
    params.push(time_slot);
    conditions.push(`time_slot = $${params.length}`);
  }

  const paginated = filters.page !== undefined || filters.limit !== undefined;
  const { page = 1, limit = 20 } = filters;
  const where = conditions.join(' AND ');
  let total;
  let pagination = '';
  if (paginated) {
    const count = await query(`SELECT COUNT(*)::int AS total FROM readings WHERE ${where}`, params);
    total = count.rows[0].total;
    params.push(limit, (page - 1) * limit);
    pagination = `LIMIT $${params.length - 1} OFFSET $${params.length}`;
  }

  const sql = `
    SELECT ${READING_COLUMNS}
    FROM readings
    WHERE ${where}
    ORDER BY reading_date DESC, ${TIME_SLOT_ORDER_SQL} ASC
    ${pagination}
  `;

  const result = await query(sql, params);
  const readings = result.rows;

  return {
    readings,
    groupedByDay: groupReadingsByDay(readings),
    total: total ?? readings.length,
    ...(paginated && { page, limit }),
  };
}

async function getReadingById(userId, readingId) {
  const result = await query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE id = $1 AND user_id = $2`,
    [readingId, userId]
  );

  if (result.rowCount === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return result.rows[0];
}

async function updateReading(userId, readingId, updates) {
  const client = await getClient();
  let targetTimeSlot = updates.time_slot;

  try {
    await client.query('BEGIN');

    const existingResult = await client.query(
      `SELECT ${READING_COLUMNS}
       FROM readings
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [readingId, userId]
    );

    if (existingResult.rowCount === 0) {
      throw new AppError('Reading not found.', 404);
    }

    const existing = existingResult.rows[0];
    const targetDate = updates.reading_date !== undefined ? updates.reading_date : existing.reading_date;
    targetTimeSlot = updates.time_slot !== undefined ? updates.time_slot : existing.time_slot;
    const targetValue =
      updates.glucose_value !== undefined ? updates.glucose_value : existing.glucose_value;

    if (isFutureDate(targetDate, updates.client_today)) {
      throw new AppError('Date cannot be in the future.', 400);
    }

    await acquireUserDateLocks(client, userId, [existing.reading_date, targetDate]);

    const dateChanged = targetDate !== existing.reading_date;
    const slotChanged = targetTimeSlot !== existing.time_slot;

    if (dateChanged) {
      const countResult = await client.query(
        `SELECT COUNT(*)::int AS total
         FROM readings
         WHERE user_id = $1 AND reading_date = $2`,
        [userId, targetDate]
      );

      if (countResult.rows[0].total >= MAX_READINGS_PER_DAY) {
        throw new AppError('You can add only 4 readings per day.', 409);
      }
    }

    if (dateChanged || slotChanged) {
      const duplicateCheck = await client.query(
        `SELECT id FROM readings
         WHERE user_id = $1 AND reading_date = $2 AND time_slot = $3 AND id <> $4`,
        [userId, targetDate, targetTimeSlot, readingId]
      );

      if (duplicateCheck.rowCount > 0) {
        throw new AppError(formatDuplicateSlotMessage(targetTimeSlot), 409);
      }
    }

    const updateResult = await client.query(
      `UPDATE readings
       SET reading_date = $1,
           time_slot = $2,
           glucose_value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING ${READING_COLUMNS}`,
      [targetDate, targetTimeSlot, targetValue, readingId, userId]
    );

    await client.query('COMMIT');
    return updateResult.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      throw new AppError(formatDuplicateSlotMessage(targetTimeSlot), 409);
    }
    throw err;
  } finally {
    client.release();
  }
}

async function deleteReading(userId, readingId) {
  const result = await query(
    `DELETE FROM readings
     WHERE id = $1 AND user_id = $2
     RETURNING ${READING_COLUMNS}`,
    [readingId, userId]
  );

  if (result.rowCount === 0) {
    throw new AppError('Reading not found.', 404);
  }

  return result.rows[0];
}

module.exports = {
  createReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
  groupReadingsByDay,
};
