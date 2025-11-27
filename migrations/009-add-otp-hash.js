// Migration: add otp_hash column and set defaults for resend tracking
module.exports = {
  up: async (pool) => {
    // Add otp_hash column
    await pool.query(`ALTER TABLE otps ADD COLUMN IF NOT EXISTS otp_hash TEXT`);
    // Ensure resend_count and last_resend_at exist (idempotent)
    await pool.query(`ALTER TABLE otps ADD COLUMN IF NOT EXISTS resend_count INTEGER DEFAULT 0`);
    await pool.query(`ALTER TABLE otps ADD COLUMN IF NOT EXISTS last_resend_at TIMESTAMP WITH TIME ZONE`);
    // Backfill: for any existing otp_code values, move to otp_hash (hashing not possible here); recommend manual reset.
    return true;
  },
  down: async (pool) => {
    await pool.query(`ALTER TABLE otps DROP COLUMN IF EXISTS otp_hash`);
    // keep resend columns on rollback? remove them to fully rollback
    await pool.query(`ALTER TABLE otps DROP COLUMN IF EXISTS resend_count`);
    await pool.query(`ALTER TABLE otps DROP COLUMN IF EXISTS last_resend_at`);
    return true;
  }
};
