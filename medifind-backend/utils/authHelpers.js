const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const JWT_ISSUER = 'medifind-api';
const JWT_AUDIENCE = 'medifind-client';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const OTP_LOCKOUT_MS = 10 * 60 * 1000;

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
 * Generate JWT token with issuer, audience, algorithm pinning, and tokenVersion
 */
const generateToken = (userId, role, tokenVersion = 0) => {
  return jwt.sign(
    { id: userId, role, tv: Number(tokenVersion) || 0 },
    getJwtSecret(),
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      algorithm: 'HS256',
    }
  );
};

/**
 * Verify JWT token with HS256 algorithm pinning and issuer/audience check
 */
const verifyAuthToken = (token) => {
  const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
  if (decoded.iss && decoded.iss !== JWT_ISSUER) {
    throw new Error('Invalid token issuer.');
  }
  if (decoded.aud && decoded.aud !== JWT_AUDIENCE) {
    throw new Error('Invalid token audience.');
  }
  return decoded;
};

/**
 * Validate active session against tokenVersion, passwordChangedAt, lockUntil, and isActive
 */
const validateAccountSession = (decoded, account) => {
  if (!account) {
    return { valid: false, status: 401, message: 'Account not found. Session is invalid.' };
  }
  if (account.isActive === false) {
    return { valid: false, status: 403, message: 'Account is deactivated. Please contact administrator.' };
  }
  if (account.lockUntil && new Date(account.lockUntil).getTime() > Date.now()) {
    return { valid: false, status: 423, message: 'Account is temporarily locked due to failed login attempts.' };
  }

  const currentVersion = Number(account.tokenVersion) || 0;
  if (decoded.tv !== undefined && Number(decoded.tv) !== currentVersion) {
    return { valid: false, status: 401, message: 'Session has been revoked. Please login again.' };
  }
  if (decoded.tv === undefined && currentVersion > 0) {
    return { valid: false, status: 401, message: 'Session has been revoked. Please login again.' };
  }

  if (account.passwordChangedAt && decoded.iat) {
    const changedSec = Math.floor(new Date(account.passwordChangedAt).getTime() / 1000);
    if (decoded.iat < changedSec) {
      return { valid: false, status: 401, message: 'Password was recently changed. Please login again.' };
    }
  }

  return { valid: true };
};

/**
 * Standard cookie configuration
 */
const getCookieOptions = (maxAgeDays = 7) => {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeDays * 24 * 60 * 60 * 1000,
  };
};

/**
 * Generate a cryptographically secure 6-digit numeric OTP
 */
const generateOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

/**
 * Constant-time OTP comparison using SHA-256 digests
 */
const timingSafeOTPCompare = (providedOTP, storedOTP) => {
  if (!providedOTP || !storedOTP) return false;
  const hashA = crypto.createHash('sha256').update(String(providedOTP).trim()).digest();
  const hashB = crypto.createHash('sha256').update(String(storedOTP).trim()).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

/**
 * Enforce strong password complexity on backend endpoints
 */
const validateStrongPassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (password.length > 128) {
    return { valid: false, message: 'Password must not exceed 128 characters.' };
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    return {
      valid: false,
      message: 'Password must contain uppercase, lowercase, a number, and a special character.',
    };
  }
  return { valid: true };
};

/**
 * Check account login lockout state
 */
const isAccountLocked = (account) => {
  if (!account || !account.lockUntil) return { locked: false, remainingMinutes: 0 };
  const diff = new Date(account.lockUntil).getTime() - Date.now();
  if (diff <= 0) return { locked: false, remainingMinutes: 0 };
  return { locked: true, remainingMinutes: Math.max(1, Math.ceil(diff / 60000)) };
};

/**
 * Record a failed password attempt and lock account at threshold
 */
const recordFailedLogin = async (account) => {
  if (!account) return;
  const now = Date.now();
  const lockExpired = account.lockUntil && new Date(account.lockUntil).getTime() <= now;
  const nextAttempts = lockExpired ? 1 : (account.failedLoginAttempts || 0) + 1;

  account.failedLoginAttempts = nextAttempts;
  if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
    account.lockUntil = new Date(now + LOCKOUT_DURATION_MS);
  } else if (lockExpired) {
    account.lockUntil = null;
  }
  await account.save({ validateBeforeSave: false });
};

/**
 * Reset failed login counters upon valid authentication
 */
const resetFailedLogins = async (account, extraUpdates = {}) => {
  if (!account) return;
  account.failedLoginAttempts = 0;
  account.lockUntil = null;
  Object.assign(account, extraUpdates);
  await account.save({ validateBeforeSave: false });
};

/**
 * Verify OTP with brute-force lockout protection and constant-time comparison
 */
const verifyOTPWithLockout = async (account, submittedOtp, otpField, expireField) => {
  if (!account) {
    return { valid: false, status: 400, message: 'Invalid verification request.' };
  }

  if (account.otpLockedUntil && new Date(account.otpLockedUntil).getTime() > Date.now()) {
    const mins = Math.max(1, Math.ceil((new Date(account.otpLockedUntil).getTime() - Date.now()) / 60000));
    return {
      valid: false,
      status: 429,
      message: `Too many invalid OTP attempts. Please request a new code after ${mins} minute(s).`,
    };
  }

  const storedOtp = account[otpField];
  const expireAt = account[expireField];

  if (!storedOtp || !expireAt || new Date(expireAt).getTime() < Date.now()) {
    return { valid: false, status: 400, message: 'Invalid or expired OTP code.' };
  }

  if (!timingSafeOTPCompare(submittedOtp, storedOtp)) {
    const nextAttempts = (account.otpAttempts || 0) + 1;
    account.otpAttempts = nextAttempts;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      account.otpLockedUntil = new Date(Date.now() + OTP_LOCKOUT_MS);
      account[otpField] = undefined;
      account[expireField] = undefined;
      await account.save({ validateBeforeSave: false });
      return {
        valid: false,
        status: 429,
        message: 'Too many invalid OTP attempts. Code invalidated for security; request a new code in 10 minutes.',
      };
    }
    await account.save({ validateBeforeSave: false });
    return { valid: false, status: 400, message: 'Invalid or expired OTP code.' };
  }

  account.otpAttempts = 0;
  account.otpLockedUntil = null;
  return { valid: true };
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
  const token = generateToken(user._id, user.role, user.tokenVersion || 0);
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
    path: '/',
  };
  res.clearCookie(cookieName, clearOptions);
  res.clearCookie('token', clearOptions);
  res.clearCookie('admin_token', clearOptions);
};

module.exports = {
  getJwtSecret,
  generateToken,
  verifyAuthToken,
  validateAccountSession,
  getCookieOptions,
  generateOTP,
  timingSafeOTPCompare,
  validateStrongPassword,
  isAccountLocked,
  recordFailedLogin,
  resetFailedLogins,
  verifyOTPWithLockout,
  getOTPExpiry,
  sendTokenResponse,
  clearTokenCookie,
};
