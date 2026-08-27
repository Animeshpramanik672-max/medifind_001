const mongoose = require('mongoose');
const Hospital = require('../models/Hospital');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Admin = require('../models/Admin');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/emailService');
const {
  generateToken,
  sendTokenResponse,
  clearTokenCookie,
  generateOTP,
  getOTPExpiry,
} = require('../utils/authHelpers');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Check if email is already registered across any collection
 */
const isEmailTakenAcrossAll = async (email) => {
  const cleanEmail = email.toLowerCase().trim();
  const [admin, doctor, user, hospital] = await Promise.all([
    Admin.findOne({ email: cleanEmail }),
    Doctor.findOne({ email: cleanEmail }),
    User.findOne({ email: cleanEmail }),
    Hospital.findOne({ email: cleanEmail }),
  ]);
  return Boolean(admin || doctor || user || hospital);
};

/**
 * POST /api/hospital/auth/register
 * Hospital Registration with document upload & geo-coordinates
 */
const registerHospital = asyncHandler(async (req, res) => {
  const {
    hospitalName,
    email,
    phone,
    password,
    hospitalType,
    registrationNumber,
    governmentRegistrationId,
    fullAddress,
    city,
    state,
    pinCode,
    country,
    latitude,
    longitude,
    emergencyService,
    numberOfDoctors,
    numberOfBeds,
  } = req.body;

  if (!hospitalName || !email || !password || !phone || !registrationNumber) {
    return res.status(400).json({
      success: false,
      message: 'Please provide all required fields: hospitalName, email, phone, password, and registrationNumber.',
    });
  }

  const cleanEmail = email.toLowerCase().trim();
  const cleanRegNo = registrationNumber.trim();

  // Check email uniqueness across collections
  if (await isEmailTakenAcrossAll(cleanEmail)) {
    return res.status(400).json({
      success: false,
      message: 'This email address is already registered in MediFind.',
    });
  }

  // Check registration number uniqueness
  const existingReg = await Hospital.findOne({ registrationNumber: cleanRegNo });
  if (existingReg) {
    return res.status(400).json({
      success: false,
      message: 'A hospital with this registration/license number is already registered.',
    });
  }

  // Handle uploaded verification document
  let verificationDocument = '';
  if (req.file) {
    const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
    verificationDocument = `${BASE_URL}/uploads/documents/${req.file.filename}`;
  }

  // Parse location coordinates [longitude, latitude]
  const parsedLng = longitude !== undefined && longitude !== '' ? parseFloat(longitude) : 0;
  const parsedLat = latitude !== undefined && latitude !== '' ? parseFloat(latitude) : 0;

  const otp = generateOTP();
  const expireAt = getOTPExpiry();

  const hospital = await Hospital.create({
    hospitalName: hospitalName.trim(),
    email: cleanEmail,
    phone: phone.trim(),
    password,
    hospitalType: hospitalType ? hospitalType.trim() : 'General Hospital',
    registrationNumber: cleanRegNo,
    governmentRegistrationId: governmentRegistrationId ? governmentRegistrationId.trim() : '',
    address: {
      fullAddress: fullAddress ? fullAddress.trim() : '',
      city: city ? city.trim() : '',
      state: state ? state.trim() : '',
      pinCode: pinCode ? pinCode.trim() : '',
      country: country ? country.trim() : 'India',
    },
    location: {
      type: 'Point',
      coordinates: [isNaN(parsedLng) ? 0 : parsedLng, isNaN(parsedLat) ? 0 : parsedLat],
    },
    emergencyService: emergencyService === 'true' || emergencyService === true,
    numberOfDoctors: numberOfDoctors ? parseInt(numberOfDoctors, 10) : 0,
    numberOfBeds: numberOfBeds ? parseInt(numberOfBeds, 10) : 0,
    availableBeds: numberOfBeds ? parseInt(numberOfBeds, 10) : 0,
    verificationDocument,
    isEmailVerified: false,
    isAccountVerified: false,
    verificationStatus: 'pending',
    isApproved: false,
    isActive: true,
    role: 'hospital',
    verifyOTP: otp,
    verifyOTPExpireAt: expireAt,
  });

  try {
    await sendVerificationEmail({ email: hospital.email, name: hospital.hospitalName, otp });
  } catch (err) {
    console.error('Failed to send verification email to hospital:', err.message);
  }

  return sendTokenResponse(
    res,
    hospital,
    201,
    'Hospital registered successfully. Please verify your official email address.'
  );
});

/**
 * POST /api/hospital/auth/login
 * Hospital Login
 */
const loginHospital = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Please provide email and password.' });
  }

  const cleanEmail = email.toLowerCase().trim();

  // Find Hospital by email with password included
  const hospital = await Hospital.findOne({ email: cleanEmail }).select('+password');
  if (!hospital) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  // Check deactivated status
  if (hospital.isActive === false) {
    return res.status(403).json({
      success: false,
      message: 'Hospital account has been deactivated. Please contact administrator support.',
    });
  }

  // Compare password
  const isMatch = await hospital.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  // Check email verification
  const isVerified = hospital.isEmailVerified || hospital.isAccountVerified;
  if (!isVerified) {
    return res.status(403).json({
      success: false,
      isEmailVerified: false,
      message: 'Please verify your official email address before logging in.',
      email: hospital.email,
    });
  }

  // Send Token Response
  return sendTokenResponse(
    res,
    hospital,
    200,
    hospital.isApproved
      ? 'Logged in successfully.'
      : 'Logged in. Your hospital credentials are currently under administrative review.'
  );
});

/**
 * POST /api/hospital/auth/send-verify-otp
 */
const sendVerifyOTP = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.user._id);
  if (!hospital) return res.status(404).json({ success: false, message: 'Hospital account not found.' });
  if (hospital.isEmailVerified || hospital.isAccountVerified) {
    return res.status(400).json({ success: false, message: 'Account email is already verified.' });
  }

  const otp = generateOTP();
  hospital.verifyOTP = otp;
  hospital.verifyOTPExpireAt = getOTPExpiry();
  await hospital.save({ validateBeforeSave: false });

  try {
    await sendVerificationEmail({ email: hospital.email, name: hospital.hospitalName, otp });
  } catch (err) {
    console.error('Failed to send verification email:', err.message);
  }

  res.json({ success: true, message: 'Verification OTP sent to hospital email.' });
});

/**
 * POST /api/hospital/auth/resend-verify-otp
 */
const resendVerifyOTP = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });

  const cleanEmail = email.toLowerCase().trim();
  const hospital = await Hospital.findOne({ email: cleanEmail });
  if (!hospital) return res.status(404).json({ success: false, message: 'Hospital account not found' });
  if (hospital.isEmailVerified || hospital.isAccountVerified) {
    return res.status(400).json({ success: false, message: 'Account email is already verified.' });
  }

  const otp = generateOTP();
  hospital.verifyOTP = otp;
  hospital.verifyOTPExpireAt = getOTPExpiry();
  await hospital.save({ validateBeforeSave: false });

  try {
    await sendVerificationEmail({ email: hospital.email, name: hospital.hospitalName, otp });
  } catch (e) {
    console.error('Failed to resend verification email:', e.message);
  }

  res.json({ success: true, message: 'Verification OTP resent to your email.' });
});

/**
 * POST /api/hospital/auth/verify-account (or verify-email)
 */
const verifyAccount = asyncHandler(async (req, res) => {
  const { otp, email } = req.body;
  if (!otp) return res.status(400).json({ success: false, message: 'OTP is required.' });

  let hospital = null;
  if (email) {
    const cleanEmail = email.toLowerCase().trim();
    hospital = await Hospital.findOne({ email: cleanEmail }).select('+verifyOTP +verifyOTPExpireAt');
  } else if (req.user) {
    hospital = await Hospital.findById(req.user._id).select('+verifyOTP +verifyOTPExpireAt');
  }

  if (!hospital) return res.status(404).json({ success: false, message: 'Hospital account not found.' });
  if (hospital.isEmailVerified || hospital.isAccountVerified) {
    return res.status(400).json({ success: false, message: 'Account is already verified.' });
  }

  if (hospital.verifyOTP !== otp || (hospital.verifyOTPExpireAt && hospital.verifyOTPExpireAt < Date.now())) {
    return res.status(400).json({ success: false, message: 'Invalid or expired OTP code.' });
  }

  hospital.isEmailVerified = true;
  hospital.isAccountVerified = true;
  hospital.verifyOTP = undefined;
  hospital.verifyOTPExpireAt = undefined;
  await hospital.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'Official email verified successfully. Account is now waiting for administrator review.',
    hospital: hospital.toSafeObject(),
  });
});

/**
 * POST /api/hospital/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Please provide hospital email address.' });

  const cleanEmail = email.toLowerCase().trim();
  const hospital = await Hospital.findOne({ email: cleanEmail });
  if (!hospital) {
    return res.status(404).json({ success: false, message: 'No hospital account found with this email.' });
  }

  const otp = generateOTP();
  hospital.resetOTP = otp;
  hospital.resetOTPExpireAt = getOTPExpiry();
  await hospital.save({ validateBeforeSave: false });

  try {
    await sendPasswordResetEmail({ email: hospital.email, name: hospital.hospitalName, otp });
  } catch (err) {
    console.error('Failed to send password reset email:', err.message);
  }

  res.json({ success: true, message: 'Password reset code sent to your official email.' });
});

/**
 * POST /api/hospital/auth/verify-reset-otp
 */
const verifyResetOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });

  const cleanEmail = email.toLowerCase().trim();
  const hospital = await Hospital.findOne({ email: cleanEmail }).select('+resetOTP +resetOTPExpireAt');
  if (!hospital) return res.status(400).json({ success: false, message: 'Invalid reset request.' });
  if (hospital.resetOTP !== otp || hospital.resetOTPExpireAt < Date.now()) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset code.' });
  }

  res.json({ success: true, message: 'Reset code verified successfully.' });
});

/**
 * POST /api/hospital/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ success: false, message: 'Email, code and new password are required.' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const hospital = await Hospital.findOne({ email: cleanEmail }).select('+resetOTP +resetOTPExpireAt');
  if (!hospital) return res.status(400).json({ success: false, message: 'Invalid reset request.' });
  if (hospital.resetOTP !== otp || hospital.resetOTPExpireAt < Date.now()) {
    return res.status(400).json({ success: false, message: 'Invalid or expired reset code.' });
  }

  hospital.password = newPassword;
  hospital.resetOTP = undefined;
  hospital.resetOTPExpireAt = undefined;
  await hospital.save();

  res.json({ success: true, message: 'Password reset successfully. You can now login with your new password.' });
});

/**
 * POST /api/hospital/auth/change-password
 */
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
  }

  const hospital = await Hospital.findById(req.user._id).select('+password');
  if (!hospital) return res.status(404).json({ success: false, message: 'Hospital not found.' });

  const isMatch = await hospital.comparePassword(currentPassword);
  if (!isMatch) return res.status(401).json({ success: false, message: 'Incorrect current password.' });

  hospital.password = newPassword;
  await hospital.save();

  res.json({ success: true, message: 'Password changed successfully.' });
});

/**
 * GET /api/hospital/profile (or /api/hospital/auth/me)
 */
const getProfile = asyncHandler(async (req, res) => {
  const hospital = await Hospital.findById(req.user._id);
  if (!hospital) return res.status(404).json({ success: false, message: 'Hospital not found.' });
  res.json({ success: true, user: hospital.toSafeObject(), hospital: hospital.toSafeObject() });
});

/**
 * PUT /api/hospital/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const hospital = req.user;
  const {
    hospitalName,
    phone,
    hospitalType,
    fullAddress,
    city,
    state,
    pinCode,
    country,
    latitude,
    longitude,
    emergencyService,
    numberOfDoctors,
    numberOfBeds,
    availableBeds,
  } = req.body;

  if (hospitalName) hospital.hospitalName = hospitalName.trim();
  if (phone) hospital.phone = phone.trim();
  if (hospitalType) hospital.hospitalType = hospitalType.trim();

  if (!hospital.address) hospital.address = {};
  if (fullAddress !== undefined) hospital.address.fullAddress = fullAddress.trim();
  if (city !== undefined) hospital.address.city = city.trim();
  if (state !== undefined) hospital.address.state = state.trim();
  if (pinCode !== undefined) hospital.address.pinCode = pinCode.trim();
  if (country !== undefined) hospital.address.country = country.trim();

  if (latitude !== undefined && longitude !== undefined) {
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (!isNaN(lat) && !isNaN(lng)) {
      hospital.location = {
        type: 'Point',
        coordinates: [lng, lat],
      };
    }
  }

  if (emergencyService !== undefined) {
    hospital.emergencyService = emergencyService === 'true' || emergencyService === true;
  }
  if (numberOfDoctors !== undefined) hospital.numberOfDoctors = parseInt(numberOfDoctors, 10);
  if (numberOfBeds !== undefined) hospital.numberOfBeds = parseInt(numberOfBeds, 10);
  if (availableBeds !== undefined) hospital.availableBeds = parseInt(availableBeds, 10);

  if (req.file) {
    const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
    hospital.verificationDocument = `${BASE_URL}/uploads/documents/${req.file.filename}`;
  }

  await hospital.save({ validateBeforeSave: false });
  res.json({
    success: true,
    message: 'Hospital profile updated successfully!',
    user: hospital.toSafeObject(),
    hospital: hospital.toSafeObject(),
  });
});

/**
 * POST /api/hospital/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

/**
 * GET /api/hospital/all (Public list of approved active hospitals for map & patient lookup)
 */
const getAllApprovedHospitals = asyncHandler(async (req, res) => {
  const { search, city, emergencyOnly } = req.query;
  const filter = {
    verificationStatus: 'approved',
    isApproved: true,
    isActive: { $ne: false },
  };

  if (emergencyOnly === 'true') {
    filter.emergencyService = true;
  }

  if (city) {
    filter['address.city'] = { $regex: city.trim(), $options: 'i' };
  }

  if (search) {
    const s = search.trim();
    filter.$or = [
      { hospitalName: { $regex: s, $options: 'i' } },
      { hospitalType: { $regex: s, $options: 'i' } },
      { 'address.city': { $regex: s, $options: 'i' } },
      { 'address.fullAddress': { $regex: s, $options: 'i' } },
    ];
  }

  const hospitals = await Hospital.find(filter)
    .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: hospitals.length,
    hospitals,
  });
});

module.exports = {
  registerHospital,
  loginHospital,
  sendVerifyOTP,
  resendVerifyOTP,
  verifyAccount,
  forgotPassword,
  verifyResetOTP,
  resetPassword,
  changePassword,
  getProfile,
  updateProfile,
  logout,
  getAllApprovedHospitals,
};
