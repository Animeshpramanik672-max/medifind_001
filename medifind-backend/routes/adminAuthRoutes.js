const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  adminLogin,
  adminLogout,
  getAdminMe,
} = require('../controllers/adminAuthController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Strict rate limiter for Admin authentication (5 attempts / 15 minutes)
const adminAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many admin authentication attempts. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Admin authentication endpoints
router.post('/login', adminAuthLimiter, adminLogin);
router.post('/logout', adminLogout);
router.get('/me', protect, authorize('admin'), getAdminMe);

module.exports = router;
