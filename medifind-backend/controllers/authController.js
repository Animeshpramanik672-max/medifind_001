const User = require('../models/User');
const Doctor = require('../models/Doctor');
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const { sendVerificationEmail, sendPasswordResetEmail, sendPasswordChangedEmail } = require('../utils/emailService');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET || 'secret123', {
    expiresIn: '30d',
  });
};

const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 30 * 24 * 60 * 60 * 1000, 
  });
};

const clearTokenCookie = (res) => {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(0),
  });
};

const findAccountByEmail = async (email, selectFields = '') => {
  let account = await User.findOne({ email }).select(selectFields);
  if (!account) {
    account = await Doctor.findOne({ email }).select(selectFields);
  }
  return account;
};

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });

  const existing = await findAccountByEmail(email);
  if (existing) return res.status(400).json({ success: false, message: 'Email already registered.' });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expireAt = Date.now() + 10 * 60 * 1000;

  const user = await User.create({ name, email, password, verifyOTP: otp, verifyOTPExpireAt: expireAt });
  try { await sendVerificationEmail({ email: user.email, name: user.name, otp }); } catch (err) {}

  const token = generateToken(user._id, 'user');
  setTokenCookie(res, token);
  res.status(201).json({ success: true, message: 'User registered. Please verify your email.', user: user.toSafeObject(), token });
});

const registerDoctor = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Please provide name, email, and password.' });

  const existing = await findAccountByEmail(email);
  if (existing) return res.status(400).json({ success: false, message: 'Email already registered.' });

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expireAt = Date.now() + 10 * 60 * 1000;

  const doctor = await Doctor.create({ name, email, password, verifyOTP: otp, verifyOTPExpireAt: expireAt });
  try { await sendVerificationEmail({ email: doctor.email, name: doctor.name, otp }); } catch (err) {}

  const token = generateToken(doctor._id, 'doctor');
  setTokenCookie(res, token);
  res.status(201).json({ success: true, message: 'Doctor registered. Please verify your email.', user: doctor.toSafeObject(), token });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Please provide email and password.' });

  const account = await findAccountByEmail(email, '+password');
  if (!account) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

  const isMatch = await account.comparePassword(password);
  if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials.' });

  const token = generateToken(account._id, account.role);
  setTokenCookie(res, token);
  res.json({ success: true, message: 'Logged in successfully.', user: account.toSafeObject(), token });
});

const googleAuth = asyncHandler(async (req, res) => {
  const { credential, role } = req.body;

  if (!credential) {
    return res.status(400).json({ success: false, message: 'Google credential is required.' });
  }

  // Verify the Google ID token server-side
  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid Google token. Please try again.' });
  }

  const payload = ticket.getPayload();
  const googleId = payload.sub;
  const email = payload.email;
  const name = payload.name;
  const profilePhoto = payload.picture || '';

  if (!email) {
    return res.status(400).json({ success: false, message: 'Unable to retrieve email from Google account.' });
  }

  let account = await findAccountByEmail(email);
  if (account) {
    // Link Google to existing account if not already linked
    if (!account.googleId) {
      account.googleId = googleId;
      account.isAccountVerified = true;
      if (profilePhoto && !account.profilePhoto) account.profilePhoto = profilePhoto;
      await account.save({ validateBeforeSave: false });
    }
  } else {
    // Create new account
    if (role === 'doctor') {
      account = await Doctor.create({ name, email, googleId, authProvider: 'google', isAccountVerified: true, profilePhoto });
    } else {
      account = await User.create({ name, email, googleId, authProvider: 'google', isAccountVerified: true, profilePhoto });
    }
  }

  const token = generateToken(account._id, account.role);
  setTokenCookie(res, token);
  res.json({ success: true, message: 'Google Auth successful', user: account.toSafeObject(), token });
});

const sendVerifyOTP = asyncHandler(async (req, res) => {
  const user = req.user.role === 'doctor' ? await Doctor.findById(req.user._id) : await User.findById(req.user._id);
  if (user.isAccountVerified) return res.status(400).json({ success: false, message: 'Account already verified.' });
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.verifyOTP = otp;
  user.verifyOTPExpireAt = Date.now() + 10 * 60 * 1000;
  await user.save({ validateBeforeSave: false });
  try { await sendVerificationEmail({ email: user.email, name: user.name, otp }); } catch (err) {}
  res.json({ success: true, message: 'Verification OTP sent to your email.' });
});

const resendVerifyOTP = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
  let account = await findAccountByEmail(email);
  if (!account) return res.status(404).json({ success: false, message: 'Account not found' });
  if (account.isAccountVerified) return res.status(400).json({ success: false, message: 'Account already verified' });
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  account.verifyOTP = otp;
  account.verifyOTPExpireAt = Date.now() + 10 * 60 * 1000;
  await account.save({ validateBeforeSave: false });
  try { await sendVerificationEmail({ email: account.email, name: account.name, otp }); } catch(e) {}
  res.json({ success: true, message: 'Verification OTP resent.' });
});

const verifyAccount = asyncHandler(async (req, res) => {
  const { otp } = req.body;
  if (!otp) return res.status(400).json({ success: false, message: 'OTP is required.' });
  const user = req.user.role === 'doctor' ? await Doctor.findById(req.user._id).select('+verifyOTP +verifyOTPExpireAt') : await User.findById(req.user._id).select('+verifyOTP +verifyOTPExpireAt');
  if (user.isAccountVerified) return res.status(400).json({ success: false, message: 'Account is already verified.' });
  if (user.verifyOTP !== otp || user.verifyOTPExpireAt < Date.now()) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
  user.isAccountVerified = true;
  user.verifyOTP = undefined;
  user.verifyOTPExpireAt = undefined;
  await user.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Account verified successfully.', user: user.toSafeObject() });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Please provide an email address.' });
  const account = await findAccountByEmail(email);
  if (!account) return res.status(404).json({ success: false, message: 'No account found with this email.' });
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  account.resetOTP = otp;
  account.resetOTPExpireAt = Date.now() + 10 * 60 * 1000;
  await account.save({ validateBeforeSave: false });
  try { await sendPasswordResetEmail({ email: account.email, name: account.name, otp }); } catch (err) {}
  res.json({ success: true, message: 'Password reset code sent to email.' });
});

const verifyResetOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
  const account = await findAccountByEmail(email, '+resetOTP +resetOTPExpireAt');
  if (!account) return res.status(400).json({ success: false, message: 'Invalid code' });
  if (account.resetOTP !== otp || account.resetOTPExpireAt < Date.now()) return res.status(400).json({ success: false, message: 'Invalid or expired code.' });
  res.json({ success: true, message: 'Code verified successfully.' });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) return res.status(400).json({ success: false, message: 'Email, code and new password are required.' });
  const account = await findAccountByEmail(email, '+resetOTP +resetOTPExpireAt');
  if (!account) return res.status(400).json({ success: false, message: 'Invalid or expired code.' });
  if (account.resetOTP !== otp || account.resetOTPExpireAt < Date.now()) return res.status(400).json({ success: false, message: 'Invalid or expired code.' });
  account.password = newPassword;
  account.resetOTP = undefined;
  account.resetOTPExpireAt = undefined;
  await account.save();
  res.json({ success: true, message: 'Password reset successfully. You can now login.' });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Passwords are required.' });
  const account = req.user.role === 'doctor' ? await Doctor.findById(req.user._id).select('+password') : await User.findById(req.user._id).select('+password');
  const isMatch = await account.comparePassword(currentPassword);
  if (!isMatch) return res.status(401).json({ success: false, message: 'Incorrect current password.' });
  account.password = newPassword;
  await account.save();
  res.json({ success: true, message: 'Password changed successfully.' });
});

const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

const getMe = asyncHandler(async (req, res) => {
  const user = req.user.role === 'doctor' ? await Doctor.findById(req.user._id) : await User.findById(req.user._id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, user: user.toSafeObject() });
});

const getAllDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find({}).select('-password -verifyOTP -resetOTP -verifyOTPExpireAt -resetOTPExpireAt');
  res.json({ success: true, count: doctors.length, doctors });
});

const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password -verifyOTP -resetOTP');
  res.json({ success: true, count: users.length, users });
});

const updateDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = req.user;
  const { specialization, experienceYears, consultationFee, clinicAddress, bio, phone, licenseNumber, hospitalName, hospitalAddress } = req.body;

  if (specialization)    doctor.specialization  = specialization.trim();
  if (experienceYears !== undefined) doctor.experienceYears  = Number(experienceYears);
  if (consultationFee !== undefined) doctor.consultationFee  = Number(consultationFee);
  if (clinicAddress)   doctor.clinicAddress   = clinicAddress.trim();
  if (bio)             doctor.bio             = bio.trim();
  if (phone)           doctor.phone           = phone.trim();
  if (licenseNumber)   doctor.licenseNumber   = licenseNumber.trim();
  if (hospitalName)    doctor.hospitalName    = hospitalName.trim();
  if (hospitalAddress) doctor.hospitalAddress = hospitalAddress.trim();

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

const updateUserProfile = asyncHandler(async (req, res) => {
  const userDoc = req.user;
  const { name, phone, gender, dob, address } = req.body;
  if (name)    userDoc.name    = name.trim();
  if (phone)   userDoc.phone   = phone.trim();
  if (gender)  userDoc.gender  = gender;
  if (dob)     userDoc.dob     = new Date(dob);
  if (address) userDoc.address = address.trim();

  if (req.files && req.files.profilePhoto && req.files.profilePhoto[0]) {
    const BASE_URL = process.env.CLIENT_URL ? 'http://localhost:4000' : 'http://localhost:4000';
    userDoc.profilePhoto = BASE_URL + '/uploads/photos/' + req.files.profilePhoto[0].filename;
  }
  userDoc.isProfileComplete = true;
  await userDoc.save({ validateBeforeSave: false });
  res.json({ success: true, message: 'Profile updated successfully!', user: userDoc.toSafeObject() });
});

const rateDoctor = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { rating, review } = req.body;
  const userId = req.user._id;

  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: 'Please provide a valid rating.' });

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
  res.json({ success: true, message: 'Review submitted successfully!', averageRating: doctor.averageRating, totalRatings: doctor.totalRatings });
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
  rateDoctor
};
// restart
