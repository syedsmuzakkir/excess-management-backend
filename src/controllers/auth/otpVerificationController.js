// OTP Verification Controller
const pool = require('../../db');
const otpsModel = require('../../models/otps');
const usersModel = require('../../models/users');


// VERIFY EMAIL OTP

async function verifyEmailOTP(req, res) {
  try {
    const { user_id, otp_code } = req.body || {};

    if (!user_id || !otp_code) {
      return res.status(400).json({ error: 'Missing user_id or otp_code' });
    }

    const emailOtp = await otpsModel.findByUserIdAndType(user_id, 'email');
    if (!emailOtp) {
      return res.status(400).json({ error: 'No email OTP found for this user' });
    }

    if (new Date(emailOtp.expires_at) < new Date()) {
      await otpsModel.deleteOTP(emailOtp.id);
      return res.status(400).json({ error: 'OTP has expired' });
    }

    const verified = await otpsModel.verifyEmailOTP(user_id, otp_code);
    if (!verified) {
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

   const email_verified =  await pool.query(
      'UPDATE users SET email_verified = true WHERE id = $1',
      [user_id]
    );
    console.log(email_verified, 'email verified status');

    await otpsModel.deleteOTP(emailOtp.id);

    console.log(`✅ Email verified for user ${user_id}`);
    return res.status(200).json({ message: 'Email verified successfully' });

  } catch (err) {
    console.error('Email verification error:', err);
    return res.status(500).json({ error: 'Email verification failed' });
  }
}


// VERIFY MOBILE OTP

async function verifyMobileOTP(req, res) {
  try {
    const { user_id, otp_code } = req.body || {};

    if (!user_id || !otp_code) {
      return res.status(400).json({ error: 'Missing user_id or otp_code' });
    }

    const mobileOtp = await otpsModel.findByUserIdAndType(user_id, 'mobile');
    if (!mobileOtp) {
      return res.status(400).json({ error: 'No mobile OTP found for this user' });
    }

    if (new Date(mobileOtp.expires_at) < new Date()) {
      await otpsModel.deleteOTP(mobileOtp.id);
      return res.status(400).json({ error: 'OTP has expired' });
    }

    const verified = await otpsModel.verifyMobileOTP(user_id, otp_code);
    if (!verified) {
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

    await pool.query(
      'UPDATE users SET phone_verified = true WHERE id = $1',
      [user_id]
    );

    await otpsModel.deleteOTP(mobileOtp.id);

    console.log(`✅ Mobile verified for user ${user_id}`);
    return res.status(200).json({ message: 'Mobile verified successfully' });

  } catch (err) {
    console.error('Mobile verification error:', err);
    return res.status(500).json({ error: 'Mobile verification failed' });
  }
}


// VERIFY BOTH EMAIL + MOBILE OTP

async function verifyBothOTP(req, res) {
  try {
    const { user_id, otp_code } = req.body || {};

    if (!user_id || !otp_code) {
      return res.status(400).json({ error: 'Missing user_id or otp_code' });
    }

    const emailOtp = await otpsModel.findByUserIdAndType(user_id, 'email');
    const mobileOtp = await otpsModel.findByUserIdAndType(user_id, 'mobile');

    if (!emailOtp || !mobileOtp) {
      return res.status(400).json({ error: 'OTP not found for email or mobile' });
    }

    if (
      new Date(emailOtp.expires_at) < new Date() ||
      new Date(mobileOtp.expires_at) < new Date()
    ) {
      await otpsModel.deleteAllOTPsForUser(user_id);
      return res.status(400).json({ error: 'OTP has expired' });
    }

    const okEmail = await otpsModel.verifyEmailOTP(user_id, otp_code);
    const okMobile = await otpsModel.verifyMobileOTP(user_id, otp_code);

    if (!okEmail || !okMobile) {
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

    await pool.query(
      'UPDATE users SET email_verified = true, phone_verified = true WHERE id = $1',
      [user_id]
    );

    await otpsModel.deleteAllOTPsForUser(user_id);

    console.log(`✅ Email and Mobile verified for user ${user_id}`);
    return res.status(200).json({ message: 'Email and Mobile verified successfully' });

  } catch (err) {
    console.error('OTP verification error:', err);
    return res.status(500).json({ error: 'Verification failed' });
  }
}


// EXPORT BLOCK

module.exports = {
  verifyEmailOTP,
  verifyMobileOTP,
  verifyBothOTP
};
