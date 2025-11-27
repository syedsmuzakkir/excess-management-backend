// Token Refresh Controller - Refresh Access Token
const tokenService = require('../../services/tokenService');
const usersModel = require('../../models/users');

/**
 * Refresh Access Token using Refresh Token
 * POST /api/auth/refresh-token
 */
async function refreshAccessToken(req, res) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        error: 'Refresh token required'
      });
    }

    // Verify refresh token signature
    let decoded;
    try {
      decoded = tokenService.verifyRefreshToken(refreshToken);
    } catch (err) {
      return res.status(401).json({
        error: 'Invalid or expired refresh token',
        action: 'login_required'
      });
    }

    // Check if token exists and is not revoked in database
    const isValid = await tokenService.isRefreshTokenValid(
      decoded.userId,
      refreshToken
    );

    if (!isValid) {
      return res.status(401).json({
        error: 'Refresh token has been revoked or expired',
        action: 'login_required'
      });
    }

    // Get fresh user data
    const user = await usersModel.findById(decoded.userId);

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    // Generate new access token
    const newAccessToken = tokenService.generateAccessToken(
      user.id,
      user.email
    );

    return res.status(200).json({
      message: 'Token refreshed successfully',
      accessToken: newAccessToken,
      expiresIn: '15m'
    });

  } catch (err) {
    console.error('Refresh token error:', err);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}

/**
 * Logout - Revoke Refresh Token
 * POST /api/auth/logout
 */
async function logout(req, res) {
  try {
    const { refreshToken } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        error: 'User not authenticated'
      });
    }

    if (!refreshToken) {
      return res.status(400).json({
        error: 'Refresh token required'
      });
    }

    // Revoke the refresh token
    await tokenService.revokeRefreshToken(userId, refreshToken);

    return res.status(200).json({
      message: 'Logged out successfully'
    });

  } catch (err) {
    console.error('Logout error:', err);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}

/**
 * Logout from All Devices - Revoke All Refresh Tokens
 * POST /api/auth/logout-all
 */
async function logoutAll(req, res) {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        error: 'User not authenticated'
      });
    }

    // Revoke all refresh tokens for user
    const count = await tokenService.revokeAllRefreshTokens(userId);

    return res.status(200).json({
      message: `Logged out from ${count} device(s)`,
      devicesRevoked: count
    });

  } catch (err) {
    console.error('Logout all error:', err);
    return res.status(500).json({
      error: 'Internal server error'
    });
  }
}

module.exports = {
  refreshAccessToken,
  logout,
  logoutAll
};
