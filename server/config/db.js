const { Pool, types } = require('pg');
const { env } = require('./env');

// Return PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// to avoid local timezone shifts during JSON serialization.
types.setTypeParser(1082, (value) => value);

function buildPoolConfig() {
  const isTest = env.NODE_ENV === 'test';
  const connectionString = isTest ? env.TEST_DATABASE_URL : env.DATABASE_URL;

  if (connectionString) {
    return {
      connectionString,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };
  }

  return {
    host: env.DB_HOST,
    port: env.DB_PORT,
    database: isTest ? env.TEST_DB_NAME : env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  };
}

const pool = new Pool(buildPoolConfig());

pool.on('error', (err) => {
  console.error('[DB] Unexpected idle client error:', err.message);
});

async function query(text, params) {
  return pool.query(text, params);
}

async function getClient() {
  return pool.connect();
}

async function testConnection() {
  const result = await pool.query('SELECT NOW() AS now, current_database() AS database');
  return result.rows[0];
}

async function closePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  getClient,
  testConnection,
  closePool,
};
