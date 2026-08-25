const express = require('express');
const rateLimit = require('express-rate-limit');
const { chatWithAI } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Rate limiter for AI Chat to prevent abuse
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'development' ? 100 : 30, // limit each IP/User to 30 requests per windowMs
  message: { success: false, message: 'Too many requests. Please try again after 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Protected route: Only authenticated users can chat with AI
router.post('/chat', protect, aiLimiter, chatWithAI);

module.exports = router;
