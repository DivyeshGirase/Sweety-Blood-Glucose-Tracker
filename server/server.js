const app = require('./app');
const { env, assertRequiredEnv } = require('./config/env');
const { testConnection, closePool } = require('./config/db');

let server;

async function startServer() {
  assertRequiredEnv();

  try {
    const dbInfo = await testConnection();
    console.log(`[DB] Connected to PostgreSQL database "${dbInfo.database}"`);
  } catch (err) {
    console.error('[DB] Failed to connect to PostgreSQL:', err.message);
    console.error('[DB] Ensure PostgreSQL is running and server/.env has valid credentials.');
    process.exit(1);
  }

  server = app.listen(env.PORT, () => {
    console.log(`[SERVER] Sweety API listening on http://localhost:${env.PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`\n[SERVER] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await closePool();
      console.log('[SERVER] Shutdown complete.');
      process.exit(0);
    });
  } else {
    await closePool();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
