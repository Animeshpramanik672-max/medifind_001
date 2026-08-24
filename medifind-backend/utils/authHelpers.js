const jwt = require('jsonwebtoken');

/**
 * Get JWT Secret safely without hardcoded fallbacks
 */
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL: JWT_SECRET environment variable is missing.');
  }
  return secret;
};

/**
 * Generate JWT token
 */
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/**
 * Standard cookie configuration
 */
const getCookieOptions = (maxAgeDays = 7) => {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: maxAgeDays * 24 * 60 * 60 * 1000,
  };
};

/**
 * Generate a 6-digit numeric OTP
 */
const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Get OTP expiry date
 */
const getOTPExpiry = () => {
  const minutes = parseInt(process.env.OTP_EXPIRY_MINUTES || '15', 10);
  return new Date(Date.now() + minutes * 60 * 1000);
};

/**
 * Send token as HTTP-only cookie + in response body
 */
const sendTokenResponse = (res, user, statusCode = 200, message = 'Success', cookieName = 'token') => {
  const token = generateToken(user._id, user.role);
  const cookieOptions = getCookieOptions(7);

  res.cookie(cookieName, token, cookieOptions);

  res.status(statusCode).json({
    success: true,
    message,
    token,
    user: typeof user.toSafeObject === 'function' ? user.toSafeObject() : user,
  });
};

/**
 * Clear auth cookies
 */
const clearTokenCookie = (res, cookieName = 'token') => {
  const clearOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  };
  res.clearCookie(cookieName, clearOptions);
  if (cookieName !== 'token') {
    res.clearCookie('token', clearOptions);
  }
};

module.exports = {
  getJwtSecret,
  generateToken,
  getCookieOptions,
  generateOTP,
  getOTPExpiry,
  sendTokenResponse,
  clearTokenCookie,
};
