// One-off migration script to create refresh_tokens table and pgcrypto extension
// Run: node scripts/db/create-refresh-tokens-table.js

const pool = require('../../src/db');

(async () => {
  try {
    console.log('Starting migration: create extension and refresh_tokens table');

    // Create extension for gen_random_uuid() if missing
    await pool.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

    // Create table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash TEXT NOT NULL,
        device_info JSONB,
        ip_address INET,
        is_revoked BOOLEAN DEFAULT false,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
        revoked_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Indexes
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_is_revoked ON refresh_tokens(is_revoked);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);`);

    console.log('Migration completed: refresh_tokens table is ready');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exitCode = 1;
  } finally {
    // Close pool
    try { await pool.end(); } catch (e) { /* ignore */ }
  }
})();
