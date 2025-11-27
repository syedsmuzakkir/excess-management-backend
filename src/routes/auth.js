// Auth Routes 
const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

// Controllers 
const registerController = require('../controllers/auth/registerController');
const loginController = require('../controllers/auth/loginController');
const otpVerificationController = require('../controllers/auth/otpVerificationController');
const resendOTPController = require('../controllers/auth/resendOTPController');
const tokenController = require('../controllers/auth/tokenController');

// Middleware
const { authenticateToken } = require('../middleware/authMiddleware');

// RATE LIMITERS 
const baseLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Rate limit exceeded' },
  skip: () => process.env.NODE_ENV === 'test'
});

const otpVerifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many OTP verification attempts' },
  skip: () => process.env.NODE_ENV === 'test'
});

const resendLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many OTP resend attempts' },
  skip: () => process.env.NODE_ENV === 'test'
});

const tokenLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Too many token requests' },
  skip: () => process.env.NODE_ENV === 'test'
});

// ROUTE DEFINITIONS 
// Registration & Login
router.post('/register', baseLimiter, registerController.register);

router.post('/login', baseLimiter, loginController.login);
router.post('/verify-login-otp', baseLimiter, loginController.verifyLoginOTP);

// Email & Mobile OTP Verification
router.post('/verify-email-otp', otpVerifyLimiter, otpVerificationController.verifyEmailOTP);
router.post('/verify-mobile-otp', otpVerifyLimiter, otpVerificationController.verifyMobileOTP);
router.post('/verify-both-otp', otpVerifyLimiter, otpVerificationController.verifyBothOTP);

// OTP Management
router.post('/resend-otp', resendLimiter, resendOTPController.resendOTP);

// Token Management
router.post('/refresh-token', tokenLimiter, tokenController.refreshAccessToken);
router.post('/logout', tokenLimiter, authenticateToken, tokenController.logout);
router.post('/logout-all', tokenLimiter, authenticateToken, tokenController.logoutAll);

// EXPORT
module.exports = router;
