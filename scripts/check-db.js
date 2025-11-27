#!/usr/bin/env node
/*
  Simple DB connectivity check that acquires and releases a client from the pool.
  No SELECT query is executed — this only tests that a client can be acquired (handshake/auth).
  Usage: node scripts/check-db.js
*/

const pool = require('../src/db');

(async () => {
  try {
    const client = await pool.connect();
    // acquired a client — release it immediately (no query executed)
    client.release();
    console.log('✅ Database connection successful (client acquired and released)');
    process.exit(0);
  } catch (err) {
    console.error('❌ Database connection failed:', err.message || err);
    process.exit(1);
  }
})();
