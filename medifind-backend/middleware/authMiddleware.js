const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');

/**
 * Protect routes — requires valid JWT
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check Authorization header first, then cookie
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided. Please login.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Choose the right collection based on the token's role
    let user;
    if (decoded.role === 'doctor') {
      user = await Doctor.findById(decoded.id);
    } else if (decoded.role === 'user') {
      user = await User.findById(decoded.id);
    } else {
      // Fallback: no role in token (old tokens) — check both collections
      user = await User.findById(decoded.id);
      if (!user) {
        user = await Doctor.findById(decoded.id);
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Token may be invalid.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please login again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token. Please login.' });
  }
};

/**
 * Doctor only middleware
 */
const doctorOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'doctor') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Doctor privileges required.',
    });
  }
  next();
};

/**
 * Verified account only
 */
const verifiedOnly = (req, res, next) => {
  if (!req.user || !req.user.isAccountVerified) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your email address first.',
    });
  }
  next();
};

module.exports = { protect, doctorOnly, verifiedOnly };
