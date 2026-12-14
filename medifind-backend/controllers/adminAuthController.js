const Admin = require('../models/Admin');
const {
  sendTokenResponse,
  clearTokenCookie,
  isAccountLocked,
  recordFailedLogin,
  resetFailedLogins,
} = require('../utils/authHelpers');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * POST /api/admin/auth/login
 * Operator-only Admin login
 */
const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide admin email and password.',
    });
  }

  const cleanEmail = String(email).toLowerCase().trim();

  // Find Admin record with password and lockout fields included
  const admin = await Admin.findOne({ email: cleanEmail }).select('+password +failedLoginAttempts +lockUntil');
  if (!admin) {
    return res.status(401).json({
      success: false,
      message: 'Invalid admin credentials.',
    });
  }

  // Check if admin is active
  if (admin.isActive === false) {
    return res.status(403).json({
      success: false,
      message: 'Admin account is deactivated. Please contact the system owner.',
    });
  }

  // Check brute-force lockout
  const lockState = isAccountLocked(admin);
  if (lockState.locked) {
    return res.status(423).json({
      success: false,
      message: `Admin account temporarily locked due to repeated failed attempts. Try again in ${lockState.remainingMinutes} minute(s).`,
    });
  }

  // Verify password
  const isMatch = await admin.comparePassword(password);
  if (!isMatch) {
    await recordFailedLogin(admin);
    return res.status(401).json({
      success: false,
      message: 'Invalid admin credentials.',
    });
  }

  // Clear failed login counters & record login timestamp
  await resetFailedLogins(admin, { lastLoginAt: new Date() });

  // Issue token & secure cookie
  return sendTokenResponse(res, admin, 200, 'Admin login successful.', 'admin_token');
});

/**
 * POST /api/admin/auth/logout
 */
const adminLogout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  return res.json({
    success: true,
    message: 'Admin logged out successfully.',
  });
});

/**
 * GET /api/admin/auth/me
 */
const getAdminMe = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.user._id);
  if (!admin) {
    return res.status(404).json({
      success: false,
      message: 'Admin account not found.',
    });
  }

  return res.json({
    success: true,
    user: admin.toSafeObject(),
  });
});

module.exports = {
  adminLogin,
  adminLogout,
  getAdminMe,
};
