const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret } = require('../utils/authHelpers');
const { protect, hospitalOnly } = require('../middleware/authMiddleware');
const {
  createEmergencyDispatch,
  getEmergencyStatus,
  cancelEmergency,
  getHospitalActiveEmergencies,
} = require('../controllers/emergencyController');

// Optional auth helper: attaches user if valid token exists, but doesn't block guests in life-or-death emergency
const optionalAuth = async (req, res, next) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies) {
      token = req.cookies.token;
    }
    if (token) {
      const secret = getJwtSecret();
      const decoded = jwt.verify(token, secret);
      if (decoded && decoded.id) {
        req.user = await User.findById(decoded.id);
      }
    }
  } catch {
    // Non-blocking for emergency
  }
  next();
};

// Public/User Routes
router.post('/dispatch', optionalAuth, createEmergencyDispatch);
router.get('/:id', getEmergencyStatus);
router.post('/:id/cancel', cancelEmergency);

// Hospital Management Route
router.get('/hospital/active', protect, hospitalOnly, getHospitalActiveEmergencies);

module.exports = router;
