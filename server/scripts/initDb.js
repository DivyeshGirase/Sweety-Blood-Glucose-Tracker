const fs = require('fs');
const path = require('path');
const { pool, closePool } = require('../config/db');

async function initDatabase() {
  const schemaPath = path.resolve(__dirname, '../config/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  console.log('[DB] Initializing Sweety database schema...');
  await pool.query(schemaSql);
  console.log('[DB] Schema initialized successfully.');
}

if (require.main === module) {
  initDatabase()
    .then(async () => {
      await closePool();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('[DB] Failed to initialize schema:', err.message);
      await closePool();
      process.exit(1);
    });
}

module.exports = { initDatabase };
