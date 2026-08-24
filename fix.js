const fs = require('fs');
let code = fs.readFileSync('e:/doctor_finding/medifind-backend/controllers/authController.js', 'utf8');

const anchorBefore = 'const { currentPassword, newPassword } = req.body;';
const anchorAfter = 'console.log("req.body:", req.body);';

const chunk = \
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'Current and new password are required.' });
  }

  const account = req.user.role === 'Doctor' 
    ? await Doctor.findById(req.user._id).select('+password') 
    : await User.findById(req.user._id).select('+password');

  const isMatch = await account.comparePassword(currentPassword);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Incorrect current password.' });
  }

  account.password = newPassword;
  await account.save();

  try {
    await sendPasswordChangedEmail({ email: account.email, name: account.name });
  } catch (err) {}

  return res.json({ success: true, message: 'Password changed successfully.' });
});

// --- 10. LOGOUT -----------------------------------------------
const logout = asyncHandler(async (req, res) => {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(0),
  });
  return res.json({ success: true, message: 'Logged out successfully.' });
});

// --- 11. GET PROFILE ------------------------------------------
const getMe = asyncHandler(async (req, res) => {
  const user = req.user.role === 'Doctor'
    ? await Doctor.findById(req.user._id)
    : await User.findById(req.user._id);

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }
  return res.json({ success: true, user: user.toSafeObject() });
});

// --- 12. GET ALL DOCTORS ---------------------------------------
const getAllDoctors = asyncHandler(async (req, res) => {
  const doctors = await Doctor.find({});
  return res.json({ success: true, count: doctors.length, doctors });
});

// --- 13. GET ALL USERS (Doctors only) -------------------------
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password -verifyOTP -resetOTP');
  return res.json({ success: true, count: users.length, users });
});

// --- 14. UPDATE DOCTOR PROFILE --------------------------------
const updateDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = req.user;

  const {
    specialization,
    experienceYears,
    consultationFee,
    clinicAddress,
    bio,
    phone,
    licenseNumber,
    hospitalName,
    hospitalAddress,
  } = req.body;

  if (!specialization || !experienceYears || !consultationFee) {
    return res.status(400).json({
      success: false,
      message: 'Specialization, experience, and consultation fee are required.',
    });
  }

  if (specialization)    doctor.specialization  = specialization.trim();
  if (experienceYears  !== undefined) doctor.experienceYears  = Number(experienceYears);
  if (consultationFee  !== undefined) doctor.consultationFee  = Number(consultationFee);
  if (clinicAddress)   doctor.clinicAddress   = clinicAddress.trim();
  if (bio)             doctor.bio             = bio.trim();
  if (phone)           doctor.phone           = phone.trim();
  if (licenseNumber)   doctor.licenseNumber   = licenseNumber.trim();
  if (hospitalName)    doctor.hospitalName    = hospitalName.trim();
  if (hospitalAddress) doctor.hospitalAddress = hospitalAddress.trim();

  // Handle uploaded files from multer
  console.log("=== updateDoctorProfile DEBUG ===");
  \;

const startIndex = code.indexOf(anchorBefore) + anchorBefore.length;
const endIndex = code.indexOf(anchorAfter);

if (startIndex > -1 && endIndex > -1) {
  const newCode = code.slice(0, startIndex) + '\\n' + chunk + '\\n  ' + code.slice(endIndex);
  fs.writeFileSync('e:/doctor_finding/medifind-backend/controllers/authController.js', newCode);
  console.log("Fixed successfully");
} else {
  console.log("Anchors not found", startIndex, endIndex);
}
