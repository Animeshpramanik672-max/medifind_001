const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  registerHospital,
  loginHospital,
  sendVerifyOTP,
  resendVerifyOTP,
  verifyAccount,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  changePassword,
  getProfile,
  updateProfile,
  updateHospitalStaffAndServices,
  logout,
  getAllApprovedHospitals,
  getHospitalAnalytics,
} = require('../controllers/hospitalAuthController');
const { protect, hospitalOnly } = require('../middleware/authMiddleware');
const { uploadHospitalDoc, uploadHospitalMedia } = require('../middleware/uploadMiddleware');

const router = express.Router();

// ─── Rate Limiters ─────────────────────────────────────────────
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'development' ? 500 : 100,
  message: { success: false, message: 'Too many attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: process.env.NODE_ENV === 'development' ? 100 : 20,
  message: { success: false, message: 'Too many OTP requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Public Hospital Auth Routes ────────────────────────────────
router.post('/auth/register', authLimiter, uploadHospitalMedia, registerHospital);
router.post('/auth/login', authLimiter, loginHospital);
router.post('/auth/logout', logout);

// Verification (Email OTP)
router.post('/auth/verify-account', otpLimiter, verifyAccount);
router.post('/auth/verify-email', otpLimiter, verifyAccount);
router.post('/auth/resend-verify-otp', otpLimiter, resendVerifyOTP);

// Password Reset
router.post('/auth/forgot-password', otpLimiter, forgotPassword);
router.post('/auth/verify-reset-otp', otpLimiter, verifyResetOTP);
router.post('/auth/reset-password', authLimiter, resetPassword);

// Public Approved Hospitals listing (For map, search, and user dashboard)
router.get('/all', getAllApprovedHospitals);

// ─── Protected Hospital Routes ──────────────────────────────────
router.get('/auth/me', protect, hospitalOnly, getProfile);
router.get('/profile', protect, hospitalOnly, getProfile);
router.get('/analytics', protect, hospitalOnly, getHospitalAnalytics);
router.put('/profile', protect, hospitalOnly, uploadHospitalMedia, updateProfile);
router.put('/profile/staff-services', protect, hospitalOnly, updateHospitalStaffAndServices);
router.post('/auth/send-verify-otp', protect, hospitalOnly, otpLimiter, sendVerifyOTP);
router.post('/auth/change-password', protect, hospitalOnly, changePassword);

module.exports = router;
