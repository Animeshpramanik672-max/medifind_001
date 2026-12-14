const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const Admin = require('../models/Admin');
const { OAuth2Client } = require('google-auth-library');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/emailService');
const {
  verifyAuthToken,
  sendTokenResponse,
  clearTokenCookie,
  generateOTP,
  getOTPExpiry,
  validateStrongPassword,
  isAccountLocked,
  recordFailedLogin,
  resetFailedLogins,
  verifyOTPWithLockout,
} = require('../utils/authHelpers');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Look up an existing User, Doctor or Hospital account by email
 */
const findAccountByEmail = async (email, selectFields = '') => {
  const cleanEmail = String(email).toLowerCase().trim();
  let account = await User.findOne({ email: cleanEmail }).select(selectFields);
  if (!account) {
    account = await Doctor.findOne({ email: cleanEmail }).select(selectFields);
  }
  if (!account) {
    account = await Hospital.findOne({ email: cleanEmail }).select(selectFields);
  }
  return account;
};

/**
 * POST /api/auth/register
 * Public Patient / User Registration
 */
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, dob } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });
  }

  const pwCheck = validateStrongPassword(password);
  if (!pwCheck.valid) {
    return res.status(400).json({ success: false, message: pwCheck.message });
  }

  const cleanEmail = String(email).toLowerCase().trim();

  // Check across all collections including Admin
  const adminExists = await Admin.findOne({ email: cleanEmail });
  const existing = await findAccountByEmail(cleanEmail);
  if (adminExists || existing) {
    return res.status(400).json({ success: false, message: 'Email already registered.' });
  }

  const otp = generateOTP();
  const expireAt = getOTPExpiry();

  // Explicitly set role = 'user' and isActive = true (never allow client-supplied role)
  const user = await User.create({
    name: String(name).trim(),
    email: cleanEmail,
    password,
    phone: phone ? String(phone).trim() : '',
    dob: dob ? new Date(dob) : null,
    role: 'user',
    isActive: true,
    verifyOTP: otp,
    verifyOTPExpireAt: expireAt,
  });

  try {
    await sendVerificationEmail({ email: user.email, name: user.name, otp });
  } catch (err) {
    console.error('Failed to send verification email:', err.message);
  }

  return sendTokenResponse(res, user, 201, 'User registered. Please verify your email.');
});

/**
 * POST /api/auth/doctor/register
 * Public Doctor Registration
 */
const registerDoctor = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });
  }

  const pwCheck = validateStrongPassword(password);
  if (!pwCheck.valid) {
    return res.status(400).json({ success: false, message: pwCheck.message });
  }

  const cleanEmail = String(email).toLowerCase().trim();

  const adminExists = await Admin.findOne({ email: cleanEmail });
  const existing = await findAccountByEmail(cleanEmail);
  if (adminExists || existing) {
    return res.status(400).json({ success: false, message: 'Email already registered.' });
  }

  const otp = generateOTP();
  const expireAt = getOTPExpiry();

  // Explicitly set role = 'doctor', verificationStatus = 'pending', isActive = true
  const doctor = await Doctor.create({
    name: String(name).trim(),
    email: cleanEmail,
    password,
    phone: phone ? String(phone).trim() : '',
    role: 'doctor',
    isActive: true,
    verificationStatus: 'pending',
    verifyOTP: otp,
    verifyOTPExpireAt: expireAt,
  });

  try {
    await sendVerificationEmail({ email: doctor.email, name: doctor.name, otp });
  } catch (err) {
    console.error('Failed to send verification email:', err.message);
  }

  return sendTokenResponse(res, doctor, 201, 'Doctor registered. Please verify your email.');
});

/**
 * POST /api/auth/login
 * Public Login for Users & Doctors
 */
const login = asyncHandler(async (req, res) => {
  const { email, password, role: requestedRole } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password.' });
  }

  const cleanEmail = String(email).toLowerCase().trim();

  // Check if this is an Admin attempting to login via public login
  const adminAccount = await Admin.findOne({ email: cleanEmail });
  if (adminAccount) {
    return res.status(403).json({
      success: false,
      message: 'Admin accounts must login via the dedicated Admin Portal.',
    });
  }

  const account = await findAccountByEmail(cleanEmail, '+password +failedLoginAttempts +lockUntil');
  if (!account) {
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  }

  if (account.role === 'hospital') {
    return res.status(403).json({
      success: false,
      message: 'Hospital accounts must login via the dedicated Hospital Portal.',
    });
  }

  if (requestedRole && ['user', 'doctor'].includes(requestedRole) && account.role !== requestedRole) {
    return res.status(403).json({
      success: false,
      message: `This email is registered as a ${account.role}. Please select the ${account.role} login option.`,
    });
  }

  // Check if account is active
  if (account.isActive === false) {
    return res.status(403).json({
      success: false,
      message: 'Account is deactivated. Please contact support.',
    });
  }

  // Check brute-force lockout
  const lockState = isAccountLocked(account);
  if (lockState.locked) {
    return res.status(423).json({
      success: false,
      message: `Account temporarily locked due to repeated failed attempts. Try again in ${lockState.remainingMinutes} minute(s).`,
    });
  }

  if (!account.password) {
    return res.status(401).json({
      success: false,
      message: 'This account uses Google Sign-In. Please continue with Google or reset your password.',
    });
  }

  const isMatch = await account.comparePassword(password);
  if (!isMatch) {
    await recordFailedLogin(account);
    return res.status(401).json({ success: false, message: 'Invalid credentials.' });
  }

  await resetFailedLogins(account);
  return sendTokenResponse(res, account, 200, 'Logged in successfully.');
});

/**
 * POST /api/auth/google
 * Google OAuth Login & Registration
 */
const googleAuth = asyncHandler(async (req, res) => {
  const { credential, role } = req.body;

  if (!credential) {
    return res.status(400).json({ success: false, message: 'Google credential is required.' });
  }

  // Security Check: Disallow admin or hospital role creation through public Google login
  if (role === 'admin' || role === 'hospital') {
    return res.status(403).json({
      success: false,
      message: 'Privileged accounts cannot be created or accessed via Google Auth.',
    });
  }

  // Verify the Google ID token or Access token
  let googleId, email, emailVerified, name, profilePhoto;

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    googleId = payload.sub;
    email = payload.email?.toLowerCase().trim();
    emailVerified = payload.email_verified === true;
    name = payload.name;
    profilePhoto = payload.picture || '';
  } catch (err) {
    // Fallback: Check if credential is an OAuth2 access token
    try {
      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${credential}` },
      });
      if (userInfoRes.ok) {
        const uInfo = await userInfoRes.json();
        googleId = uInfo.sub;
        email = uInfo.email?.toLowerCase().trim();
        emailVerified = uInfo.email_verified === true;
        name = uInfo.name;
        profilePhoto = uInfo.picture || '';
      } else {
        return res.status(401).json({ success: false, message: 'Invalid Google token. Please try again.' });
      }
    } catch (fetchErr) {
      return res.status(401).json({ success: false, message: 'Invalid Google token. Please try again.' });
    }
  }

  if (!email) {
    return res.status(400).json({ success: false, message: 'Unable to retrieve email from Google account.' });
  }

  if (!emailVerified) {
    return res.status(401).json({
      success: false,
      message: 'Your Google account email must be verified before signing in.',
    });
  }

  // Security Check: Disallow admin account access via Google Auth
  const adminAccount = await Admin.findOne({ email });
  if (adminAccount) {
    return res.status(403).json({
      success: false,
      message: 'Admin accounts cannot be accessed via Google Auth. Please login via the Admin Portal.',
    });
  }

  let account = await findAccountByEmail(email, '+failedLoginAttempts +lockUntil');

  if (account) {
    if (account.role === 'hospital') {
      return res.status(403).json({
        success: false,
        message: 'Hospital accounts must login via the dedicated Hospital Portal.',
      });
    }

    // Check account status
    if (account.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Account is deactivated. Please contact support.',
      });
    }

    // Link Google ID if not already linked (safe because emailVerified === true)
    const updates = {};
    if (!account.googleId) {
      updates.googleId = googleId;
      updates.isAccountVerified = true;
      if (profilePhoto && !account.profilePhoto) updates.profilePhoto = profilePhoto;
    }
    await resetFailedLogins(account, updates);
  } else {
    // Onboard new user / doctor with validated role
    const sanitizedRole = role === 'doctor' ? 'doctor' : 'user';

    if (sanitizedRole === 'doctor') {
      account = await Doctor.create({
        name: name || email.split('@')[0],
        email,
        googleId,
        authProvider: 'google',
        role: 'doctor',
        isActive: true,
        isAccountVerified: true,
        verificationStatus: 'pending',
        profilePhoto,
      });
    } else {
      account = await User.create({
        name: name || email.split('@')[0],
        email,
        googleId,
        authProvider: 'google',
        role: 'user',
        isActive: true,
        isAccountVerified: true,
        profilePhoto,
      });
    }
  }

  return sendTokenResponse(res, account, 200, 'Google Auth successful.');
});

/**
 * POST /api/auth/send-verify-otp
 */
const sendVerifyOTP = asyncHandler(async (req, res) => {
  const user = req.user.role === 'doctor'
    ? await Doctor.findById(req.user._id).select('+otpLockedUntil +otpAttempts')
    : await User.findById(req.user._id).select('+otpLockedUntil +otpAttempts');

  if (!user) return res.status(404).json({ success: false, message: 'Account not found.' });
  if (user.isAccountVerified) return res.status(400).json({ success: false, message: 'Account already verified.' });

  const otp = generateOTP();
  user.verifyOTP = otp;
  user.verifyOTPExpireAt = getOTPExpiry();
  user.otpAttempts = 0;
  user.otpLockedUntil = null;
  await user.save({ validateBeforeSave: false });

  try {
    await sendVerificationEmail({ email: user.email, name: user.name, otp });
  } catch (err) {
    console.error('Failed to send verification email:', err.message);
  }

  res.json({ success: true, message: 'Verification OTP sent to your email.' });
});

/**
 * POST /api/auth/resend-verify-otp
 */
const resendVerifyOTP = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

  const cleanEmail = String(email).toLowerCase().trim();
  const account = await findAccountByEmail(cleanEmail, '+otpLockedUntil +otpAttempts');
  if (!account) {
    return res.json({ success: true, message: 'If an unverified account exists with that email, an OTP has been sent.' });
  }
  if (account.isAccountVerified) return res.status(400).json({ success: false, message: 'Account already verified' });

  const otp = generateOTP();
  account.verifyOTP = otp;
  account.verifyOTPExpireAt = getOTPExpiry();
  account.otpAttempts = 0;
  account.otpLockedUntil = null;
  await account.save({ validateBeforeSave: false });

  try {
    await sendVerificationEmail({ email: account.email, name: account.name, otp });
  } catch (e) {
    console.error('Failed to resend verification email:', e.message);
  }

  res.json({ success: true, message: 'Verification OTP resent.' });
});

/**
 * POST /api/auth/verify-account
 */
const verifyAccount = asyncHandler(async (req, res) => {
  const { otp, email } = req.body;
  if (!otp) return res.status(400).json({ success: false, message: 'OTP is required.' });

  let account = null;
  if (email) {
    const cleanEmail = String(email).toLowerCase().trim();
    account = await findAccountByEmail(cleanEmail, '+verifyOTP +verifyOTPExpireAt +otpAttempts +otpLockedUntil');
  } else if (req.user) {
    account = req.user.role === 'doctor'
      ? await Doctor.findById(req.user._id).select('+verifyOTP +verifyOTPExpireAt +otpAttempts +otpLockedUntil')
      : await User.findById(req.user._id).select('+verifyOTP +verifyOTPExpireAt +otpAttempts +otpLockedUntil');
  }

  if (!account) return res.status(404).json({ success: false, message: 'Account not found. Please provide email.' });
  if (account.isAccountVerified) return res.status(400).json({ success: false, message: 'Account is already verified.' });

  const otpCheck = await verifyOTPWithLockout(account, otp, 'verifyOTP', 'verifyOTPExpireAt');
  if (!otpCheck.valid) {
    return res.status(otpCheck.status).json({ success: false, message: otpCheck.message });
  }

  account.isAccountVerified = true;
  account.verifyOTP = undefined;
  account.verifyOTPExpireAt = undefined;
  await account.save({ validateBeforeSave: false });

  return sendTokenResponse(res, account, 200, 'Account verified successfully.');
});

/**
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Please provide an email address.' });

  const cleanEmail = String(email).toLowerCase().trim();
  const account = await findAccountByEmail(cleanEmail, '+otpAttempts +otpLockedUntil');

  if (account) {
    const otp = generateOTP();
    account.resetOTP = otp;
    account.resetOTPExpireAt = getOTPExpiry();
    account.otpAttempts = 0;
    account.otpLockedUntil = null;
    await account.save({ validateBeforeSave: false });

    try {
      await sendPasswordResetEmail({ email: account.email, name: account.name, otp });
    } catch (err) {
      console.error('Failed to send password reset email:', err.message);
    }
  }

  // Constant non-enumerating response regardless of whether email exists
  res.json({ success: true, message: 'If an account exists with that email, a password reset code has been sent.' });
});

/**
 * POST /api/auth/verify-otp
 */
const verifyResetOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });

  const cleanEmail = String(email).toLowerCase().trim();
  const account = await findAccountByEmail(cleanEmail, '+resetOTP +resetOTPExpireAt +otpAttempts +otpLockedUntil');
  if (!account) return res.status(400).json({ success: false, message: 'Invalid or expired code.' });

  const otpCheck = await verifyOTPWithLockout(account, otp, 'resetOTP', 'resetOTPExpireAt');
  if (!otpCheck.valid) {
    return res.status(otpCheck.status).json({ success: false, message: otpCheck.message });
  }

  await account.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Code verified successfully.' });
});

/**
 * POST /api/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ success: false, message: 'Email, code and new password are required.' });
  }

  const pwCheck = validateStrongPassword(newPassword);
  if (!pwCheck.valid) {
    return res.status(400).json({ success: false, message: pwCheck.message });
  }

  const cleanEmail = String(email).toLowerCase().trim();
  const account = await findAccountByEmail(cleanEmail, '+resetOTP +resetOTPExpireAt +otpAttempts +otpLockedUntil +failedLoginAttempts +lockUntil');
  if (!account) return res.status(400).json({ success: false, message: 'Invalid or expired code.' });

  const otpCheck = await verifyOTPWithLockout(account, otp, 'resetOTP', 'resetOTPExpireAt');
  if (!otpCheck.valid) {
    return res.status(otpCheck.status).json({ success: false, message: otpCheck.message });
  }

  account.password = newPassword;
  account.resetOTP = undefined;
  account.resetOTPExpireAt = undefined;
  account.failedLoginAttempts = 0;
  account.lockUntil = null;
  account.tokenVersion = (account.tokenVersion || 0) + 1;
  await account.save();

  clearTokenCookie(res);
  res.json({ success: true, message: 'Password reset successfully. You can now login.' });
});

/**
 * POST /api/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Passwords are required.' });
  }

  if (currentPassword === newPassword) {
    return res.status(400).json({ success: false, message: 'New password must be different from current password.' });
  }

  const pwCheck = validateStrongPassword(newPassword);
  if (!pwCheck.valid) {
    return res.status(400).json({ success: false, message: pwCheck.message });
  }

  let account = null;
  if (req.user.role === 'doctor') {
    account = await Doctor.findById(req.user._id).select('+password');
  } else if (req.user.role === 'hospital') {
    account = await Hospital.findById(req.user._id).select('+password');
  } else if (req.user.role === 'admin') {
    account = await Admin.findById(req.user._id).select('+password');
  } else {
    account = await User.findById(req.user._id).select('+password');
  }

  if (!account) return res.status(404).json({ success: false, message: 'Account not found.' });

  const isMatch = await account.comparePassword(currentPassword);
  if (!isMatch) return res.status(401).json({ success: false, message: 'Incorrect current password.' });

  account.password = newPassword;
  account.tokenVersion = (account.tokenVersion || 0) + 1;
  await account.save();

  const cookieName = account.role === 'admin' ? 'admin_token' : 'token';
  return sendTokenResponse(res, account, 200, 'Password changed successfully. Other sessions have been signed out.', cookieName);
});

/**
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const revokeAll = req.body?.allDevices === true || req.query?.allDevices === 'true';
  if (revokeAll) {
    try {
      const authHeader = req.headers.authorization || '';
      const rawToken = authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : (req.cookies?.admin_token || req.cookies?.token);
      if (rawToken) {
        const decoded = verifyAuthToken(rawToken);
        if (decoded?.id) {
          const Model =
            decoded.role === 'admin' ? Admin :
            decoded.role === 'hospital' ? Hospital :
            decoded.role === 'doctor' ? Doctor : User;
          await Model.findByIdAndUpdate(decoded.id, { $inc: { tokenVersion: 1 } });
        }
      }
    } catch (_) {
      // Ignore expired/invalid tokens during logout
    }
  }
  clearTokenCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

/**
 * GET /api/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  let user = null;
  if (req.user.role === 'doctor') {
    user = await Doctor.findById(req.user._id);
  } else if (req.user.role === 'hospital') {
    user = await Hospital.findById(req.user._id);
  } else if (req.user.role === 'admin') {
    user = await Admin.findById(req.user._id);
  } else {
    user = await User.findById(req.user._id);
  }

  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, user: user.toSafeObject() });
});

/**
 * GET /api/auth/doctors (Public list of doctors - Admin Approved Only)
 */
const getAllDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find({
    isActive: { $ne: false },
    $or: [
      { verificationStatus: 'approved' },
      { isApproved: true },
    ],
  }).select('-password -verifyOTP -resetOTP -verifyOTPExpireAt -resetOTPExpireAt -tokenVersion');
  res.json({ success: true, count: doctors.length, doctors });
});

/**
 * GET /api/auth/users
 */
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ isActive: { $ne: false } })
    .select('-password -verifyOTP -resetOTP -verifyOTPExpireAt -resetOTPExpireAt');
  res.json({ success: true, count: users.length, users });
});

/**
 * PUT /api/auth/doctor/profile
 */
const updateDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = req.user;
  const {
    specialization,
    experienceYears,
    consultationFee,
    clinicAddress,
    city,
    state,
    pinCode,
    latitude,
    longitude,
    bio,
    phone,
    licenseNumber,
    hospitalName,
    hospitalAddress,
  } = req.body;

  if (specialization)    doctor.specialization  = specialization.trim();
  if (experienceYears !== undefined) doctor.experienceYears  = Number(experienceYears);
  if (consultationFee !== undefined) doctor.consultationFee  = Number(consultationFee);
  if (clinicAddress)   doctor.clinicAddress   = clinicAddress.trim();
  if (city)            doctor.city            = city.trim();
  if (state)           doctor.state           = state.trim();
  if (pinCode)         doctor.pinCode         = pinCode.trim();
  if (bio)             doctor.bio             = bio.trim();
  if (phone)           doctor.phone           = phone.trim();
  if (licenseNumber)   doctor.licenseNumber   = licenseNumber.trim();
  if (hospitalName)    doctor.hospitalName    = hospitalName.trim();
  if (hospitalAddress) doctor.hospitalAddress = hospitalAddress.trim();

  // Location & Coordinates
  const parsedLat = latitude !== undefined && latitude !== '' ? parseFloat(latitude) : null;
  const parsedLng = longitude !== undefined && longitude !== '' ? parseFloat(longitude) : null;

  if (parsedLat !== null && parsedLng !== null && !isNaN(parsedLat) && !isNaN(parsedLng)) {
    doctor.location = {
      type: 'Point',
      coordinates: [parsedLng, parsedLat],
      city: (city || doctor.city || '').trim(),
      state: (state || doctor.state || '').trim(),
      pinCode: (pinCode || doctor.pinCode || '').trim(),
    };
  }

  if (req.files) {
    const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
    if (req.files.profilePhoto && req.files.profilePhoto[0]) {
      doctor.profilePhoto = BASE_URL + '/uploads/photos/' + req.files.profilePhoto[0].filename;
    }
    if (req.files.licenseDocument && req.files.licenseDocument[0]) {
      doctor.licenseDocument = BASE_URL + '/uploads/documents/' + req.files.licenseDocument[0].filename;
    }
    if (req.files.documents && req.files.documents.length > 0) {
      const newDocs = req.files.documents.map(f => BASE_URL + '/uploads/documents/' + f.filename);
      doctor.documents = [...(doctor.documents || []), ...newDocs];
    }
  }

  doctor.isProfileComplete = true;
  await doctor.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Profile updated successfully!', user: doctor.toSafeObject() });
});

/**
 * PUT /api/auth/user/profile
 */
const updateUserProfile = asyncHandler(async (req, res) => {
  const userDoc = req.user;
  const { name, phone, gender, dob, address, bloodGroup, latitude, longitude, city, state, pinCode } = req.body;
  if (name)                     userDoc.name       = name.trim();
  if (phone !== undefined)      userDoc.phone      = phone.trim();
  if (gender !== undefined)     userDoc.gender     = gender;
  if (dob)                      userDoc.dob        = new Date(dob);
  if (address !== undefined)    userDoc.address    = address.trim();
  if (bloodGroup !== undefined) userDoc.bloodGroup = bloodGroup.trim();

  // Handle Location & Coordinates
  const parsedLat = latitude !== undefined && latitude !== '' ? parseFloat(latitude) : null;
  const parsedLng = longitude !== undefined && longitude !== '' ? parseFloat(longitude) : null;

  if (parsedLat !== null && parsedLng !== null && !isNaN(parsedLat) && !isNaN(parsedLng)) {
    userDoc.location = {
      type: 'Point',
      coordinates: [parsedLng, parsedLat],
      city: (city || userDoc.location?.city || '').trim(),
      state: (state || userDoc.location?.state || '').trim(),
      pinCode: (pinCode || userDoc.location?.pinCode || '').trim(),
    };
  } else if (city !== undefined || state !== undefined || pinCode !== undefined) {
    if (!userDoc.location) {
      userDoc.location = { type: 'Point', coordinates: [88.3639, 22.5726] };
    }
    if (city !== undefined) userDoc.location.city = city.trim();
    if (state !== undefined) userDoc.location.state = state.trim();
    if (pinCode !== undefined) userDoc.location.pinCode = pinCode.trim();
  }

  if (req.files && req.files.profilePhoto && req.files.profilePhoto[0]) {
    const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
    userDoc.profilePhoto = BASE_URL + '/uploads/photos/' + req.files.profilePhoto[0].filename;
  }
  userDoc.isProfileComplete = true;
  await userDoc.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Profile updated successfully!', user: userDoc.toSafeObject() });
});

/**
 * POST /api/auth/doctor/:doctorId/rate
 */
const rateDoctor = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { rating, review } = req.body;
  const userId = req.user._id;

  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ success: false, message: 'Please provide a valid rating.' });
  }

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });

  const existingRatingIndex = doctor.ratings.findIndex(r => r.user.toString() === userId.toString());
  if (existingRatingIndex >= 0) {
    doctor.ratings[existingRatingIndex].rating = Number(rating);
    doctor.ratings[existingRatingIndex].review = review || '';
    doctor.ratings[existingRatingIndex].date = Date.now();
  } else {
    doctor.ratings.push({ user: userId, rating: Number(rating), review: review || '' });
  }

  doctor.totalRatings = doctor.ratings.length;
  doctor.averageRating = doctor.ratings.reduce((acc, curr) => acc + curr.rating, 0) / doctor.totalRatings;
  await doctor.save({ validateBeforeSave: false });
  res.json({
    success: true,
    message: 'Review submitted successfully!',
    averageRating: doctor.averageRating,
    totalRatings: doctor.totalRatings,
  });
});

// ─── NEW FEATURES ─────────────────────────────────────────────

/**
 * POST /api/auth/user/save-doctor
 * Toggle saved doctor
 */
const toggleSavedDoctor = asyncHandler(async (req, res) => {
  const { doctorId } = req.body;
  if (!doctorId) return res.status(400).json({ success: false, message: 'Doctor ID is required' });

  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  const index = user.savedDoctors.indexOf(doctorId);
  if (index === -1) {
    user.savedDoctors.push(doctorId);
  } else {
    user.savedDoctors.splice(index, 1);
  }

  await user.save({ validateBeforeSave: false });
  res.json({ success: true, savedDoctors: user.savedDoctors });
});

/**
 * PUT /api/auth/user/notifications/read
 * Mark all notifications as read
 */
const markNotificationsRead = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });

  user.notifications.forEach((n) => (n.isRead = true));
  await user.save({ validateBeforeSave: false });

  res.json({ success: true, notifications: user.notifications });
});

module.exports = {
  registerUser,
  registerDoctor,
  login,
  googleAuth,
  sendVerifyOTP,
  verifyAccount,
  resendVerifyOTP,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  changePassword,
  logout,
  getMe,
  getAllDoctors,
  getAllUsers,
  updateDoctorProfile,
  updateUserProfile,
  rateDoctor,
  toggleSavedDoctor,
  markNotificationsRead,
};
