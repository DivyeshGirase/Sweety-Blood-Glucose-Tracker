const bcrypt = require('bcrypt');
const { pool, closePool } = require('../config/db');
const { initDatabase } = require('./initDb');

const DEMO_USER = {
  name: 'Alex Morgan',
  email: 'demo@sweety.app',
  password: 'Password123!',
};

function formatLocalDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSampleReadings() {
  const today = new Date();
  const readings = [];

  // Recent 10 days (skipping future dates, keeping up to 4 slots per day)
  const recentPatterns = [
    { offset: 0, values: { morning: 94, after_breakfast: 132, after_lunch: 126 } },
    { offset: 1, values: { morning: 98, after_breakfast: 141, after_lunch: 135, after_dinner: 122 } },
    { offset: 2, values: { morning: 91, after_breakfast: 128, after_lunch: 119, after_dinner: 116 } },
    { offset: 3, values: { morning: 105, after_breakfast: 152, after_lunch: 138, after_dinner: 129 } },
    { offset: 4, values: { morning: 89, after_breakfast: 124, after_dinner: 114 } },
    { offset: 5, values: { morning: 96, after_breakfast: 137, after_lunch: 131, after_dinner: 120 } },
    { offset: 7, values: { morning: 102, after_breakfast: 146, after_lunch: 129, after_dinner: 125 } },
    { offset: 9, values: { morning: 93, after_breakfast: 130, after_lunch: 122, after_dinner: 118 } },
  ];

  for (const entry of recentPatterns) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - entry.offset);
    const dateStr = formatLocalDate(d);
    for (const [timeSlot, glucoseValue] of Object.entries(entry.values)) {
      readings.push({ reading_date: dateStr, time_slot: timeSlot, glucose_value: glucoseValue });
    }
  }

  // Previous calendar month samples so Previous Monthly Report is rich
  const prevMonthDays = [3, 8, 14, 19, 24];
  const prevMonthValues = [
    { morning: 101, after_breakfast: 148, after_lunch: 134, after_dinner: 127 },
    { morning: 95, after_breakfast: 139, after_lunch: 128, after_dinner: 119 },
    { morning: 110, after_breakfast: 158, after_lunch: 142, after_dinner: 131 },
    { morning: 92, after_breakfast: 131, after_lunch: 124, after_dinner: 117 },
    { morning: 97, after_breakfast: 144, after_lunch: 133, after_dinner: 123 },
  ];

  prevMonthDays.forEach((day, idx) => {
    const d = new Date(today.getFullYear(), today.getMonth() - 1, day);
    const dateStr = formatLocalDate(d);
    for (const [timeSlot, glucoseValue] of Object.entries(prevMonthValues[idx])) {
      readings.push({ reading_date: dateStr, time_slot: timeSlot, glucose_value: glucoseValue });
    }
  });

  return readings;
}

async function seedDatabase() {
  await initDatabase();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const hashedPassword = await bcrypt.hash(DEMO_USER.password, 10);

    const userResult = await client.query(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
       RETURNING id, name, email`,
      [DEMO_USER.name, DEMO_USER.email.toLowerCase(), hashedPassword]
    );

    const user = userResult.rows[0];
    const sampleReadings = buildSampleReadings();

    let insertedCount = 0;
    for (const reading of sampleReadings) {
      const res = await client.query(
        `INSERT INTO readings (user_id, reading_date, time_slot, glucose_value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING`,
        [user.id, reading.reading_date, reading.time_slot, reading.glucose_value]
      );
      insertedCount += res.rowCount;
    }

    await client.query('COMMIT');
    console.log(`[SEED] Demo user ready: ${user.email} (password: ${DEMO_USER.password})`);
    console.log(`[SEED] Inserted ${insertedCount} new sample readings (${sampleReadings.length} total defined).`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await closePool();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[SEED] Failed to seed database:', err.message);
      await closePool();
      process.exit(1);
    });
}

module.exports = { seedDatabase, DEMO_USER };
