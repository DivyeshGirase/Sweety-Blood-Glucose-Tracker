process.env.NODE_ENV = 'test';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'sweety-test-suite-jwt-secret-key-do-not-use-in-prod';
}

const request = require('supertest');
const app = require('../app');
const { pool, closePool } = require('../config/db');
const { initDatabase } = require('../scripts/initDb');

async function ensureTestDatabaseReady() {
  const result = await pool.query('SELECT current_database() AS db_name');
  const dbName = result.rows[0]?.db_name || '';

  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(
      `Refusing to run destructive tests against non-test database "${dbName}". ` +
        'Configure TEST_DATABASE_URL or TEST_DB_NAME containing "test".'
    );
  }

  await initDatabase();
}

async function resetDatabase() {
  await pool.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
}

async function registerAndGetAuth({ name, email, password = 'Password123!' }) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email, password });

  if (res.status !== 201) {
    throw new Error(`Failed to register test user ${email}: ${JSON.stringify(res.body)}`);
  }

  return {
    user: res.body.data.user,
    token: res.body.data.token,
  };
}

function getPastDateString(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getFutureDateString(daysAhead = 5) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

module.exports = {
  app,
  request,
  pool,
  closePool,
  ensureTestDatabaseReady,
  resetDatabase,
  registerAndGetAuth,
  getPastDateString,
  getFutureDateString,
};
