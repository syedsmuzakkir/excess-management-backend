// JWT Token Service - Generate and Validate Tokens
const jwt = require('jsonwebtoken');
const pool = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production';
const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || '7d'; // 7 days

/**
 * Generate Access Token
 * @param {string} userId - User ID
 * @param {string} email - User email
 * @returns {string} JWT Access Token
 */
function generateAccessToken(userId, email) {
  return jwt.sign(
    {
      userId,
      email,
      type: 'access'
    },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

/**
 * Generate Refresh Token
 * @param {string} userId - User ID
 * @returns {string} JWT Refresh Token
 */
function generateRefreshToken(userId) {
  return jwt.sign(
    {
      userId,
      type: 'refresh'
    },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
}

/**
 * Generate both tokens
 * @param {string} userId - User ID
 * @param {string} email - User email
 * @returns {Object} { accessToken, refreshToken }
 */
function generateTokenPair(userId, email) {
  return {
    accessToken: generateAccessToken(userId, email),
    refreshToken: generateRefreshToken(userId)
  };
}

/**
 * Verify Access Token
 * @param {string} token - JWT token
 * @returns {Object} Decoded token payload
 */
function verifyAccessToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    throw new Error(`Invalid access token: ${err.message}`);
  }
}

/**
 * Verify Refresh Token
 * @param {string} token - JWT token
 * @returns {Object} Decoded token payload
 */
function verifyRefreshToken(token) {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET);
  } catch (err) {
    throw new Error(`Invalid refresh token: ${err.message}`);
  }
}

/**
 * Decode token without verification (for debugging)
 * @param {string} token - JWT token
 * @returns {Object} Decoded token payload
 */
function decodeToken(token) {
  return jwt.decode(token);
}

/**
 * Store refresh token in database for tracking and revocation
 * @param {string} userId - User ID
 * @param {string} refreshToken - Refresh token
 * @param {string} deviceInfo - Device information (optional)
 * @param {string} ipAddress - IP address (optional)
 * @returns {Promise<Object>} Stored token record
 */
async function storeRefreshToken(userId, refreshToken, deviceInfo = null, ipAddress = null) {
  try {
    const decoded = decodeToken(refreshToken);
    const result = await pool.query(
      `INSERT INTO refresh_tokens 
        (user_id, token_hash, device_info, ip_address, expires_at, created_at) 
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, user_id, device_info, created_at, expires_at`,
      [
        userId,
        refreshToken, // In production, hash this token
        deviceInfo,
        ipAddress,
        new Date(decoded.exp * 1000) // Convert exp from seconds to milliseconds
      ]
    );
    return result.rows[0];
  } catch (err) {
    console.error('Error storing refresh token:', err);
    throw err;
  }
}

/**
 * Revoke refresh token
 * @param {string} userId - User ID
 * @param {string} refreshToken - Refresh token to revoke
 * @returns {Promise<boolean>} True if revoked successfully
 */
async function revokeRefreshToken(userId, refreshToken) {
  try {
    const result = await pool.query(
      `UPDATE refresh_tokens 
       SET is_revoked = true, revoked_at = NOW() 
       WHERE user_id = $1 AND token_hash = $2
       RETURNING id`,
      [userId, refreshToken]
    );
    return result.rows.length > 0;
  } catch (err) {
    console.error('Error revoking refresh token:', err);
    throw err;
  }
}

/**
 * Check if refresh token is valid and not revoked
 * @param {string} userId - User ID
 * @param {string} refreshToken - Refresh token
 * @returns {Promise<boolean>} True if valid and not revoked
 */
async function isRefreshTokenValid(userId, refreshToken) {
  try {
    const result = await pool.query(
      `SELECT id FROM refresh_tokens 
       WHERE user_id = $1 AND token_hash = $2 AND is_revoked = false 
       AND expires_at > NOW()
       LIMIT 1`,
      [userId, refreshToken]
    );
    return result.rows.length > 0;
  } catch (err) {
    console.error('Error checking refresh token validity:', err);
    return false;
  }
}

/**
 * Revoke all refresh tokens for a user (logout from all devices)
 * @param {string} userId - User ID
 * @returns {Promise<number>} Number of tokens revoked
 */
async function revokeAllRefreshTokens(userId) {
  try {
    const result = await pool.query(
      `UPDATE refresh_tokens 
       SET is_revoked = true, revoked_at = NOW() 
       WHERE user_id = $1 AND is_revoked = false
       RETURNING id`,
      [userId]
    );
    return result.rows.length;
  } catch (err) {
    console.error('Error revoking all refresh tokens:', err);
    throw err;
  }
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
  decodeToken,
  storeRefreshToken,
  revokeRefreshToken,
  isRefreshTokenValid,
  revokeAllRefreshTokens
};
