const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  registerUser,
  registerDoctor,
  login,
  sendVerifyOTP,
  resendVerifyOTP,
  verifyAccount,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  changePassword,
  logout,
  getMe,
  getAllDoctors,
  getAllUsers,
  googleAuth,
  updateDoctorProfile,
  updateUserProfile,
  rateDoctor,
} = require('../controllers/authController');
const { protect, doctorOnly, verifiedOnly } = require('../middleware/authMiddleware');
const { uploadProfileFiles } = require('../middleware/uploadMiddleware');

const router = express.Router();

// ─── Rate Limiters ─────────────────────────────────────────────

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 500 : 100,
  message: { success: false, message: 'Too many attempts. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: process.env.NODE_ENV === 'development' ? 100 : 20,
  message: { success: false, message: 'Too many OTP requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// ─── Public Routes ─────────────────────────────────────────────

// Registration
router.post('/register', authLimiter, registerUser);
router.post('/doctor/register', authLimiter, registerDoctor);

// Login & Logout
router.post('/login', authLimiter, login);
router.post('/google', authLimiter, googleAuth);
router.post('/logout', logout);

// Verification (Public link + code)
router.post('/verify-account', otpLimiter, verifyAccount);
router.post('/resend-verify-otp', otpLimiter, resendVerifyOTP);

// Password Reset
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/verify-otp', otpLimiter, verifyResetOTP);
router.post('/reset-password', authLimiter, resetPassword);

// ─── Protected Routes ──────────────────────────────────────────

// Get current user profile
router.get('/me', protect, getMe);

// Request verification code while logged in (but not verified)
router.post('/send-verify-otp', protect, otpLimiter, sendVerifyOTP);

// Change password (logged-in)
router.post('/change-password', protect, changePassword);

// ─── DATA FETCHING ROUTES ─────────────────────────────────────
// Get all doctors with complete profiles (public)
router.get('/doctors', getAllDoctors);

// Get all users (Only Doctors can see the user list)
router.get('/users', protect, doctorOnly, getAllUsers);

// ─── DOCTOR PROFILE ───────────────────────────────────────────
// Update/complete doctor's profile — handles multipart/form-data (files + text)
router.put('/doctor/profile', protect, doctorOnly, uploadProfileFiles, updateDoctorProfile);

// Rate a doctor (Users only)
router.post('/doctor/:doctorId/rate', protect, rateDoctor);

// Update user profile (photo + text fields)
router.put('/user/profile', protect, uploadProfileFiles, updateUserProfile);

// Toggle saved doctor
router.post('/user/save-doctor', protect, require('../controllers/authController').toggleSavedDoctor);

// Mark notifications read
router.put('/user/notifications/read', protect, require('../controllers/authController').markNotificationsRead);

module.exports = router;
