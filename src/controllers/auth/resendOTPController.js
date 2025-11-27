// Resend OTP (Auto-detect Channels)
const { v4: uuidv4 } = require('uuid');
const otpsModel = require('../../models/otps');
const otpService = require('../../services/otpService');
const usersModel = require('../../models/users');
const pool = require('../../db');

// Helper: Get registered channels for a user
async function getRegisteredChannels(user) {
  const channels = [];
  if (user.email) channels.push('email');
  if (user.phone_number) channels.push('mobile');
  return channels;
}

// Helper: Identify which channels currently have valid OTPs
async function getActiveOtpChannels(user_id) {
  const res = await pool.query(
    `SELECT otp_type 
       FROM otps
      WHERE user_id = $1
        AND expires_at > NOW()
      ORDER BY created_at DESC`,
    [user_id]
  );

  return res.rows.map(row => row.otp_type);
}

// Helper: Issue a fresh OTP for a given channel
async function issueOtp(user_id, channel) {
  const otp = otpService.generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const otpId = uuidv4();

  if (channel === 'email') {
    await otpsModel.createEmailOTP({
      id: otpId,
      user_id,
      otp_code: otp,
      expires_at: expiresAt
    });
  } else {
    await otpsModel.createOTP({
      id: otpId,
      user_id,
      otp_code: otp,
      expires_at: expiresAt
    });
  }

  return otp;
}

// Helper: Deliver the OTP through email or SMS
async function deliverOtp(user, channel, otp) {
  if (channel === 'email') {
    return otpService.sendEmailOTP(user.email, otp);
  }

  return otpService.sendOTP(user.phone_number, otp);
}

// RESEND OTP — AUTO-DETECT CHANNELS
async function resendOTP(req, res) {
  try {
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'Missing user_id' });
    }

    const user = await usersModel.findById(user_id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Registered channels (email, mobile)
    const registered = await getRegisteredChannels(user);

    if (registered.length === 0) {
      return res.status(400).json({ error: 'User has no registered channels' });
    }

    // Channels with active OTPs
    let channels = await getActiveOtpChannels(user_id);

    // If none active → resend to all registered channels
    if (channels.length === 0) {
      channels = registered;
    }

    // Deduplicate
    channels = [...new Set(channels)];

    const results = [];

    for (const channel of channels) {
      try {
        const { canResend, reason } = await otpsModel.canResend(user_id, channel);

        if (!canResend) {
          results.push({ channel, success: false, reason });
          continue;
        }

        // Replace old OTPs
        await otpsModel.deleteOTPsForUserByType(user_id, channel);

        // Generate new OTP
        const otp = await issueOtp(user_id, channel);

        // Increase resend count
        await otpsModel.incrementResendCount(user_id, channel);

        // Deliver OTP
        await deliverOtp(user, channel, otp);

        results.push({
          channel,
          success: true,
          message: `OTP resent to ${channel}`
        });

      } catch (err) {
        results.push({
          channel,
          success: false,
          reason: err.message || 'Failed to resend'
        });
      }
    }

    const successCount = results.filter(r => r.success).length;

    if (successCount === 0) {
      return res.status(429).json({
        error: 'Could not resend any OTP',
        channels: results
      });
    }

    return res.status(200).json({
      message: 'OTP resent',
      channels: results,
      note: 'Resend allowed again after 30 seconds per channel'
    });

  } catch (err) {
    console.error('Resend OTP error:', err);
    return res.status(500).json({ error: 'Failed to resend OTP' });
  }
}


// EXPORT BLOCK
module.exports = {
  resendOTP
};
