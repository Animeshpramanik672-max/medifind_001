const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const Admin = require('../models/Admin');
const { getJwtSecret } = require('../utils/authHelpers');

/**
 * Protect routes — requires valid JWT token and active database record
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check Authorization header first, then cookies (token or admin_token)
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies) {
      token = req.cookies.admin_token || req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided. Please login.',
      });
    }

    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);

    if (!decoded || !decoded.id) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token payload. Please login again.',
      });
    }

    // Identify account collection based on signed token role
    let account = null;
    if (decoded.role === 'admin') {
      account = await Admin.findById(decoded.id);
    } else if (decoded.role === 'hospital') {
      account = await Hospital.findById(decoded.id);
    } else if (decoded.role === 'doctor') {
      account = await Doctor.findById(decoded.id);
    } else if (decoded.role === 'user') {
      account = await User.findById(decoded.id);
    } else {
      // Fallback for legacy tokens without role claim
      account = await Admin.findById(decoded.id);
      if (!account) account = await Hospital.findById(decoded.id);
      if (!account) account = await Doctor.findById(decoded.id);
      if (!account) account = await User.findById(decoded.id);
    }

    if (!account) {
      return res.status(401).json({
        success: false,
        message: 'Account not found. Session is invalid.',
      });
    }

    // Check if account is deactivated
    if (account.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Please contact administrator.',
      });
    }

    req.user = account;
    req.role = account.role;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session expired. Please login again.',
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid token. Authentication failed.',
    });
  }
};

/**
 * Role-based authorization middleware generator
 * Usage: authorize('admin'), authorize('doctor', 'admin'), etc.
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Requires ${roles.join(' or ')} privileges.`,
      });
    }
    next();
  };
};

/**
 * Doctor only middleware wrapper
 */
const doctorOnly = (req, res, next) => {
  return authorize('doctor')(req, res, next);
};

/**
 * Hospital only middleware wrapper
 */
const hospitalOnly = (req, res, next) => {
  return authorize('hospital')(req, res, next);
};

/**
 * Admin only middleware wrapper
 */
const adminOnly = (req, res, next) => {
  return authorize('admin')(req, res, next);
};

/**
 * Verified account only (email OTP verified)
 */
const verifiedOnly = (req, res, next) => {
  const isVerified = req.user?.isAccountVerified || req.user?.isEmailVerified;
  if (!req.user || !isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your email address first.',
    });
  }
  next();
};

/**
 * Approved Hospital only middleware
 */
const approvedHospitalOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'hospital') {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Hospital privileges required.',
    });
  }
  if (req.user.verificationStatus !== 'approved' || !req.user.isApproved) {
    return res.status(403).json({
      success: false,
      message: 'Your hospital account is currently under admin verification.',
      verificationStatus: req.user.verificationStatus,
      isApproved: req.user.isApproved,
    });
  }
  next();
};

module.exports = {
  protect,
  authorize,
  adminOnly,
  doctorOnly,
  hospitalOnly,
  verifiedOnly,
  approvedHospitalOnly,
};

