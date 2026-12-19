const { query } = require('../config/db');
const { EMPTY_REPORT_MESSAGE, TIME_SLOT_ORDER_SQL } = require('../utils/constants');
const { getMonthToDateRange, getPreviousMonthRange } = require('../utils/dateUtils');

const READING_COLUMNS = 'id, user_id, reading_date, time_slot, glucose_value, created_at, updated_at';

async function buildPeriodReport(userId, { reportType, selectedDate, startDate, endDate }) {
  const aggregateSql = `
    SELECT
      COUNT(*)::int AS total_readings,
      MAX(glucose_value)::int AS highest,
      MIN(glucose_value)::int AS lowest,
      ROUND(AVG(glucose_value), 1)::float AS average
    FROM readings
    WHERE user_id = $1
      AND reading_date BETWEEN $2 AND $3
  `;

  const readingsSql = `
    SELECT ${READING_COLUMNS}
    FROM readings
    WHERE user_id = $1
      AND reading_date BETWEEN $2 AND $3
    ORDER BY reading_date ASC, ${TIME_SLOT_ORDER_SQL} ASC
  `;

  const dailyBreakdownSql = `
    SELECT
      reading_date,
      COUNT(*)::int AS total_readings,
      MAX(glucose_value)::int AS highest,
      MIN(glucose_value)::int AS lowest,
      ROUND(AVG(glucose_value), 1)::float AS average
    FROM readings
    WHERE user_id = $1
      AND reading_date BETWEEN $2 AND $3
    GROUP BY reading_date
    ORDER BY reading_date ASC
  `;

  const [aggResult, readingsResult, breakdownResult] = await Promise.all([
    query(aggregateSql, [userId, startDate, endDate]),
    query(readingsSql, [userId, startDate, endDate]),
    query(dailyBreakdownSql, [userId, startDate, endDate]),
  ]);

  const stats = aggResult.rows[0];
  const totalReadings = stats.total_readings || 0;
  const isEmpty = totalReadings === 0;

  return {
    reportType,
    selectedDate,
    startDate,
    endDate,
    totalReadings,
    highest: isEmpty ? null : stats.highest,
    lowest: isEmpty ? null : stats.lowest,
    average: isEmpty ? null : Number(stats.average.toFixed(1)),
    emptyMessage: isEmpty ? EMPTY_REPORT_MESSAGE : null,
    readings: readingsResult.rows,
    dailyBreakdown: breakdownResult.rows.map((row) => ({
      reading_date: row.reading_date,
      totalReadings: row.total_readings,
      highest: row.highest,
      lowest: row.lowest,
      average: Number(row.average.toFixed(1)),
    })),
  };
}

async function getDailyReport(userId, dateStr) {
  return buildPeriodReport(userId, {
    reportType: 'daily',
    selectedDate: dateStr,
    startDate: dateStr,
    endDate: dateStr,
  });
}

async function getMonthToDateReport(userId, dateStr) {
  const { startDate, endDate } = getMonthToDateRange(dateStr);
  return buildPeriodReport(userId, {
    reportType: 'month_to_date',
    selectedDate: dateStr,
    startDate,
    endDate,
  });
}

async function getPreviousMonthlyReport(userId, dateStr) {
  const { startDate, endDate } = getPreviousMonthRange(dateStr);
  return buildPeriodReport(userId, {
    reportType: 'monthly',
    selectedDate: dateStr,
    startDate,
    endDate,
  });
}

module.exports = {
  buildPeriodReport,
  getDailyReport,
  getMonthToDateReport,
  getPreviousMonthlyReport,
};
