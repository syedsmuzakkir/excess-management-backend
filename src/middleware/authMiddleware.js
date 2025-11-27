// Authentication Middleware - Verify Access Tokens
const tokenService = require('../services/tokenService');

/**
 * Middleware to verify JWT access token
 * Attach decoded token to req.user
 */
function authenticateToken(req, res, next) {
  try {
    // Get token from Authorization header: "Bearer <token>"
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        error: 'Access token missing',
        action: 'provide_token'
      });
    }

    // Verify token
    const decoded = tokenService.verifyAccessToken(token);
    
    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      type: decoded.type
    };

    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or expired access token',
      action: 'refresh_token',
      details: err.message
    });
  }
}

/**
 * Optional authentication middleware
 * Doesn't fail if token is missing, but validates if present
 */
function optionalAuthenticateToken(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = tokenService.verifyAccessToken(token);
      req.user = {
        userId: decoded.userId,
        email: decoded.email,
        type: decoded.type
      };
    }

    next();
  } catch (err) {
    console.warn('Invalid optional token:', err.message);
    next(); // Continue without user
  }
}

module.exports = {
  authenticateToken,
  optionalAuthenticateToken
};
