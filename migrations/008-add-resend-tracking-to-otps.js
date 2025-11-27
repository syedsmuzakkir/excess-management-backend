module.exports = {
  name: '008-add-resend-tracking-to-otps',
  description: 'Add resend_count and last_resend_at columns to track OTP resends',
  async up(db) {
    try {
      // Add columns if they don't exist
      await db.query(`
        ALTER TABLE otps 
        ADD COLUMN IF NOT EXISTS resend_count INTEGER DEFAULT 0,
        ADD COLUMN IF NOT EXISTS last_resend_at TIMESTAMP;
      `);
      console.log('✅ Added resend tracking columns to otps table');
    } catch (err) {
      console.error('❌ Migration failed:', err.message);
      throw err;
    }
  },
  async down(db) {
    try {
      await db.query(`
        ALTER TABLE otps 
        DROP COLUMN IF EXISTS resend_count,
        DROP COLUMN IF EXISTS last_resend_at;
      `);
      console.log('✅ Rolled back resend tracking columns');
    } catch (err) {
      console.error('❌ Rollback failed:', err.message);
      throw err;
    }
  }
};
