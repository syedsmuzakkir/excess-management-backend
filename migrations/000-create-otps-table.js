module.exports = {
  name: '000-create-otps-table',
  description: 'Create otps table for storing one-time passwords for email and mobile verification',
  async up(db) {
    try {
      await db.query(`
        CREATE TABLE IF NOT EXISTS otps (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          otp_hash TEXT,
          otp_type VARCHAR DEFAULT 'mobile',
          expires_at TIMESTAMP NOT NULL,
          resend_count INTEGER DEFAULT 0,
          last_resend_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW()
        );
      `);
      // Create index for faster lookups
      await db.query(`
        CREATE INDEX IF NOT EXISTS idx_otps_user_id ON otps(user_id);
        CREATE INDEX IF NOT EXISTS idx_otps_user_type ON otps(user_id, otp_type);
      `);
      console.log('✅ Created otps table with indexes');
    } catch (err) {
      console.error('❌ Migration failed:', err.message);
      throw err;
    }
  },
  async down(db) {
    try {
      await db.query('DROP TABLE IF EXISTS otps CASCADE');
      console.log('✅ Dropped otps table');
    } catch (err) {
      console.error('❌ Rollback failed:', err.message);
      throw err;
    }
  }
};
