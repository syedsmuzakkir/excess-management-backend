// OTP Model 
const pool = require('../db');
const bcrypt = require('bcrypt');

// CREATE MOBILE OTP
async function createOTP({ id, user_id, otp_code, expires_at }) {
  const otp_hash = await bcrypt.hash(String(otp_code), 12);
  await pool.query(
    'INSERT INTO otps (id, user_id, otp_hash, otp_type, expires_at, resend_count, last_resend_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [id, user_id, otp_hash, 'mobile', expires_at, 0, null]
  );
}

// CREATE EMAIL OTP
async function createEmailOTP({ id, user_id, otp_code, expires_at }) {
  const otp_hash = await bcrypt.hash(String(otp_code), 12);
  await pool.query(
    'INSERT INTO otps (id, user_id, otp_hash, otp_type, expires_at, resend_count, last_resend_at) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [id, user_id, otp_hash, 'email', expires_at, 0, null]
  );
}

// FINDERS
async function findByUserId(user_id) {
  const res = await pool.query(
    'SELECT * FROM otps WHERE user_id = $1 ORDER BY expires_at DESC',
    [user_id]
  );
  return res.rows[0];
}

async function findByUserIdAndType(user_id, otp_type) {
  const res = await pool.query(
    'SELECT * FROM otps WHERE user_id = $1 AND otp_type = $2 ORDER BY expires_at DESC LIMIT 1',
    [user_id, otp_type]
  );
  return res.rows[0];
}

async function findById(id) {
  const res = await pool.query(
    'SELECT * FROM otps WHERE id = $1 LIMIT 1',
    [id]
  );
  return res.rows[0];
}

// VERIFICATION (uses hashed OTP)
async function verifyOTP(user_id, otp_code) {
  const res = await pool.query(
    'SELECT otp_hash FROM otps WHERE user_id = $1 AND expires_at > NOW() ORDER BY expires_at DESC LIMIT 1',
    [user_id]
  );
  if (!res.rows.length) return false;
  return bcrypt.compare(String(otp_code), res.rows[0].otp_hash);
}

async function verifyEmailOTP(user_id, otp_code) {
  const res = await pool.query(
    'SELECT otp_hash FROM otps WHERE user_id = $1 AND otp_type = $2 AND expires_at > NOW() ORDER BY expires_at DESC LIMIT 1',
    [user_id, 'email']
  );
  if (!res.rows.length) return false;
  return bcrypt.compare(String(otp_code), res.rows[0].otp_hash);
}

async function verifyMobileOTP(user_id, otp_code) {
  const res = await pool.query(
    'SELECT otp_hash FROM otps WHERE user_id = $1 AND otp_type = $2 AND expires_at > NOW() ORDER BY expires_at DESC LIMIT 1',
    [user_id, 'mobile']
  );
  if (!res.rows.length) return false;
  return bcrypt.compare(String(otp_code), res.rows[0].otp_hash);
}

// DELETE OPS
async function deleteOTP(id) {
  await pool.query('DELETE FROM otps WHERE id = $1', [id]);
}

async function deleteAllOTPsForUser(user_id) {
  await pool.query('DELETE FROM otps WHERE user_id = $1', [user_id]);
}

async function deleteOTPsForUserByType(user_id, otp_type) {
  await pool.query(
    'DELETE FROM otps WHERE user_id = $1 AND otp_type = $2',
    [user_id, otp_type]
  );
}

async function deleteExpiredOTPs() {
  const res = await pool.query(
    'DELETE FROM otps WHERE expires_at < NOW() RETURNING id'
  );
  return res.rows.length;
}

// RESEND MANAGEMENT
async function getResendCount(user_id, otp_type) {
  const res = await pool.query(
    'SELECT resend_count FROM otps WHERE user_id = $1 AND otp_type = $2 LIMIT 1',
    [user_id, otp_type]
  );
  return res.rows.length ? res.rows[0].resend_count : 0;
}

async function incrementResendCount(user_id, otp_type) {
  await pool.query(
    'UPDATE otps SET resend_count = resend_count + 1, last_resend_at = NOW() WHERE user_id = $1 AND otp_type = $2',
    [user_id, otp_type]
  );
}

// Cooldown + limit logic
async function canResend(user_id, otp_type) {
  const res = await pool.query(
    'SELECT resend_count, last_resend_at FROM otps WHERE user_id = $1 AND otp_type = $2 LIMIT 1',
    [user_id, otp_type]
  );

  if (!res.rows.length) {
    return { canResend: false, reason: 'OTP not found' };
  }

  const otp = res.rows[0];

  if (otp.resend_count >= 3) {
    return { canResend: false, reason: 'Maximum resend limit (3) exceeded' };
  }

  if (otp.last_resend_at) {
    const secondsElapsed =
      (new Date() - new Date(otp.last_resend_at)) / 1000;

    if (secondsElapsed < 30) {
      return {
        canResend: false,
        reason: `Please wait ${Math.ceil(30 - secondsElapsed)} seconds before resending`
      };
    }
  }

  return { canResend: true };
}

// FINAL EXPORT BLOCK (Clean, Minimal, Traditional)
module.exports = {
  createOTP,
  createEmailOTP,

  findByUserId,
  findByUserIdAndType,
  findById,

  verifyOTP,
  verifyEmailOTP,
  verifyMobileOTP,

  deleteOTP,
  deleteAllOTPsForUser,
  deleteOTPsForUserByType,
  deleteExpiredOTPs,

  getResendCount,
  incrementResendCount,
  canResend
};
