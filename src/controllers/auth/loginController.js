
// Login + MFA OTP Controller 
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');
const usersModel = require('../../models/users');
const otpsModel = require('../../models/otps');
const otpService = require('../../services/otpService');
const tokenService = require('../../services/tokenService');
const pool = require('../../db');


// LOGIN (STEP 1) — CREDENTIAL CHECK + SEND MFA OTP

async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Missing email or password' });
    }

    const user = await usersModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Enforce verified email before login
    if (!user.email_verified) {
      return res.status(403).json({
        error: 'Email not verified',
        action: 'verify_email',
        user_id: user.id
      });
    }

    // Generate MFA challenge
    const otp = otpService.generateOTP();
    const expiry = new Date(
      Date.now() +
      (process.env.MFA_OTP_TTL_SECONDS
        ? Number(process.env.MFA_OTP_TTL_SECONDS) * 1000
        : 5 * 60 * 1000)
    );

    const challengeId = uuidv4();

    // Create login OTP (email channel)
    await otpsModel.createEmailOTP({
      id: challengeId,
      user_id: user.id,
      otp_code: otp,
      expires_at: expiry
    });

    // Deliver OTP
    try {
      await otpService.sendEmailOTP(user.email, otp);
    } catch (sendErr) {
      console.error('Failed to send login OTP:', sendErr);
      return res.status(500).json({ error: 'Failed to send login OTP' });
    }

    return res.status(202).json({
      message: 'MFA required',
      action: 'mfa_required',
      challenge_id: challengeId,
      user_id: user.id
    });

  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}



// VERIFY MFA OTP (STEP 2) — FINALIZE LOGIN

async function verifyLoginOTP(req, res) {
  try {
    const { challenge_id, user_id, otp_code } = req.body || {};

    if ((!challenge_id && !user_id) || !otp_code) {
      return res.status(400).json({
        error: 'Missing challenge_id/user_id or otp_code'
      });
    }

    let challenge;

    // Prefer challenge_id → exact OTP instance
    if (challenge_id) {
      challenge = await otpsModel.findById(challenge_id);
      if (!challenge) {
        return res.status(400).json({ error: 'Invalid challenge id' });
      }
    } else {
      // Fallback for simple clients → latest email OTP for user
      challenge = await otpsModel.findByUserIdAndType(user_id, 'email');
      if (!challenge) {
        return res.status(400).json({ error: 'No pending OTP challenge found for user' });
      }
    }

    // Expiry check
    if (new Date(challenge.expires_at) < new Date()) {
      await otpsModel.deleteOTP(challenge.id);
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Verify OTP via hashed lookup
    const verified =
      challenge.otp_type === 'email'
        ? await otpsModel.verifyEmailOTP(challenge.user_id, otp_code)
        : await otpsModel.verifyMobileOTP(challenge.user_id, otp_code);

    if (!verified) {
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

    // Get user info for token
    const user = await usersModel.findById(challenge.user_id);

    // Generate JWT tokens (access + refresh)
    const { accessToken, refreshToken } = tokenService.generateTokenPair(
      challenge.user_id,
      user.email
    );

    // Store refresh token in database for tracking/revocation
    await tokenService.storeRefreshToken(
      challenge.user_id,
      refreshToken,
      JSON.stringify(req.body.device || {}),
      req.ip || null
    );

    // Cleanup OTP
    await otpsModel.deleteOTP(challenge.id);

    return res.status(200).json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user_id: challenge.user_id,
      email: user.email,
      expiresIn: '15m'
    });

  } catch (err) {
    console.error('verifyLoginOTP error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}



// EXPORT BLOCK

module.exports = {
  login,
  verifyLoginOTP
};
