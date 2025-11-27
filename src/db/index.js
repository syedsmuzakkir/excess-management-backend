const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres@localhost:5432/excess_management'
});

// Runtime logging: helpful to see when pool creates a client and to catch unexpected errors
pool.on('connect', () => {
  console.log('Postgres pool: client connected');
});

pool.on('error', (err) => {
  console.error('Postgres pool: unexpected error on idle client', err);
});

module.exports = pool;

// Immediate connectivity check (no SELECT) using try/catch.
(async () => {
  try {
    const client = await pool.connect();
    client.release();
    console.log('✅ Database connection successful (client acquired and released)');
  } catch (err) {
    console.error('❌ Database connection failed:', err.message || err);
  }
})();
