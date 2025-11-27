module.exports = {
  name: '007-add-otp-type',
  description: 'Add otp_type column to otps table to support email and mobile OTP verification',
  async up(db) {
    try {
      // Check if otp_type column already exists
      const result = await db.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name='otps' AND column_name='otp_type'
      `);
      
      if (result.rows.length === 0) {
        // Column doesn't exist, create it
        await db.query(`
          ALTER TABLE otps 
          ADD COLUMN otp_type VARCHAR DEFAULT 'mobile'
        `);
        console.log('✅ Added otp_type column to otps table');
      } else {
        console.log('✅ otp_type column already exists');
      }
    } catch (err) {
      console.error('❌ Migration failed:', err.message);
      throw err;
    }
  },
  async down(db) {
    try {
      await db.query(`
        ALTER TABLE otps 
        DROP COLUMN IF EXISTS otp_type
      `);
      console.log('✅ Rolled back otp_type column');
    } catch (err) {
      console.error('❌ Rollback failed:', err.message);
      throw err;
    }
  }
};
