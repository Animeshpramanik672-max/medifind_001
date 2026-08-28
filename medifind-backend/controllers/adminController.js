const mongoose = require('mongoose');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const Appointment = require('../models/Appointment');
const { sendHospitalApprovalEmail, sendHospitalRejectionEmail } = require('../utils/emailService');

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * GET /api/admin/stats
 * Overview dashboard metrics
 */
const getAdminStats = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalDoctors,
    pendingDoctors,
    approvedDoctors,
    rejectedDoctors,
    totalHospitals,
    pendingHospitals,
    approvedHospitals,
    rejectedHospitals,
    totalAppointments,
    confirmedAppointments,
    pendingAppointments,
    cancelledAppointments,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: { $ne: false } }),
    Doctor.countDocuments(),
    Doctor.countDocuments({ verificationStatus: 'pending' }),
    Doctor.countDocuments({ verificationStatus: 'approved' }),
    Doctor.countDocuments({ verificationStatus: 'rejected' }),
    Hospital.countDocuments(),
    Hospital.countDocuments({ verificationStatus: 'pending' }),
    Hospital.countDocuments({ verificationStatus: 'approved' }),
    Hospital.countDocuments({ verificationStatus: 'rejected' }),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: 'confirmed' }),
    Appointment.countDocuments({ status: 'pending' }),
    Appointment.countDocuments({ status: 'cancelled' }),
  ]);

  return res.json({
    success: true,
    stats: {
      users: {
        total: totalUsers,
        active: activeUsers,
        inactive: totalUsers - activeUsers,
      },
      doctors: {
        total: totalDoctors,
        pendingVerification: pendingDoctors,
        approved: approvedDoctors,
        rejected: rejectedDoctors,
      },
      hospitals: {
        total: totalHospitals,
        pendingVerification: pendingHospitals,
        approved: approvedHospitals,
        rejected: rejectedHospitals,
      },
      appointments: {
        total: totalAppointments,
        confirmed: confirmedAppointments,
        pending: pendingAppointments,
        cancelled: cancelledAppointments,
      },
    },
  });
});

/**
 * GET /api/admin/users
 * Retrieve all registered patients
 */
const getAllUsers = asyncHandler(async (req, res) => {
  const { search, status } = req.query;
  const filter = {};

  if (status === 'active') {
    filter.isActive = { $ne: false };
  } else if (status === 'inactive') {
    filter.isActive = false;
  }

  if (search) {
    const s = search.trim();
    filter.$or = [
      { name: { $regex: s, $options: 'i' } },
      { email: { $regex: s, $options: 'i' } },
      { phone: { $regex: s, $options: 'i' } },
    ];
  }

  const users = await User.find(filter)
    .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
    .sort({ createdAt: -1 });

  return res.json({
    success: true,
    count: users.length,
    users,
  });
});

/**
 * GET /api/admin/doctors
 * Retrieve all doctors with complete profile, document & verification status
 */
const getAllDoctors = asyncHandler(async (req, res) => {
  const { search, verificationStatus, isActive } = req.query;
  const filter = {};

  if (verificationStatus) {
    filter.verificationStatus = verificationStatus;
  }

  if (isActive === 'true') {
    filter.isActive = { $ne: false };
  } else if (isActive === 'false') {
    filter.isActive = false;
  }

  if (search) {
    const s = search.trim();
    filter.$or = [
      { name: { $regex: s, $options: 'i' } },
      { email: { $regex: s, $options: 'i' } },
      { specialization: { $regex: s, $options: 'i' } },
      { hospitalName: { $regex: s, $options: 'i' } },
      { licenseNumber: { $regex: s, $options: 'i' } },
    ];
  }

  const doctors = await Doctor.find(filter)
    .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
    .sort({ createdAt: -1 });

  return res.json({
    success: true,
    count: doctors.length,
    doctors,
  });
});

/**
 * GET /api/admin/appointments
 * Retrieve all appointments across the system
 */
const getAllAppointments = asyncHandler(async (req, res) => {
  const { status, date } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (date) filter.date = date;

  const appointments = await Appointment.find(filter)
    .populate('doctor', 'name specialization hospitalName profilePhoto consultationFee phone email')
    .populate('user', 'name email phone gender profilePhoto bloodGroup')
    .sort({ date: -1, createdAt: -1 });

  return res.json({
    success: true,
    count: appointments.length,
    appointments,
  });
});

/**
 * PATCH /api/admin/doctors/:id/approve
 * Approve doctor's medical license and credential verification
 */
const approveDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid doctor ID format.' });
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' });
  }

  doctor.verificationStatus = 'approved';
  doctor.isApproved = true;
  await doctor.save({ validateBeforeSave: false });

  return res.json({
    success: true,
    message: `Dr. ${doctor.name} has been approved.`,
    doctor: doctor.toSafeObject(),
  });
});

/**
 * PATCH /api/admin/doctors/:id/reject
 * Reject doctor's medical credentials
 */
const rejectDoctor = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid doctor ID format.' });
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' });
  }

  doctor.verificationStatus = 'rejected';
  doctor.isApproved = false;
  await doctor.save({ validateBeforeSave: false });

  return res.json({
    success: true,
    message: `Dr. ${doctor.name} credentials have been rejected.`,
    doctor: doctor.toSafeObject(),
  });
});

/**
 * PATCH /api/admin/users/:id/status
 * Toggle or update patient account active/suspended state
 */
const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid user ID format.' });
  }

  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ success: false, message: 'isActive must be a boolean.' });
  }

  const user = await User.findById(id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  user.isActive = isActive;
  await user.save({ validateBeforeSave: false });

  return res.json({
    success: true,
    message: `User ${user.name} is now ${isActive ? 'active' : 'suspended'}.`,
    user: user.toSafeObject(),
  });
});

/**
 * PATCH /api/admin/doctors/:id/status
 * Toggle or update doctor account active/suspended state
 */
const updateDoctorStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid doctor ID format.' });
  }

  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ success: false, message: 'isActive must be a boolean.' });
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' });
  }

  doctor.isActive = isActive;
  await doctor.save({ validateBeforeSave: false });

  return res.json({
    success: true,
    message: `Doctor ${doctor.name} is now ${isActive ? 'active' : 'suspended'}.`,
    doctor: doctor.toSafeObject(),
  });
});

/**
 * GET /api/admin/hospitals
 * Retrieve all registered hospitals with filters
 */
const getAllHospitals = asyncHandler(async (req, res) => {
  const { search, verificationStatus, isActive } = req.query;
  const filter = {};

  if (verificationStatus) {
    filter.verificationStatus = verificationStatus;
  }

  if (isActive === 'true') {
    filter.isActive = { $ne: false };
  } else if (isActive === 'false') {
    filter.isActive = false;
  }

  if (search) {
    const s = search.trim();
    filter.$or = [
      { hospitalName: { $regex: s, $options: 'i' } },
      { email: { $regex: s, $options: 'i' } },
      { phone: { $regex: s, $options: 'i' } },
      { hospitalType: { $regex: s, $options: 'i' } },
      { registrationNumber: { $regex: s, $options: 'i' } },
      { 'address.city': { $regex: s, $options: 'i' } },
      { 'address.state': { $regex: s, $options: 'i' } },
    ];
  }

  const hospitals = await Hospital.find(filter)
    .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
    .sort({ createdAt: -1 });

  return res.json({
    success: true,
    count: hospitals.length,
    hospitals,
  });
});

/**
 * GET /api/admin/hospitals/pending
 * Retrieve only pending hospital registration requests
 */
const getPendingHospitals = asyncHandler(async (req, res) => {
  const pendingHospitals = await Hospital.find({
    $or: [
      { status: 'pending' },
      { verificationStatus: 'pending' },
      { isApproved: false },
    ],
  })
    .select('-password -verifyOTP -verifyOTPExpireAt -resetOTP -resetOTPExpireAt')
    .sort({ createdAt: -1 });

  return res.json({
    success: true,
    count: pendingHospitals.length,
    hospitals: pendingHospitals,
  });
});


/**
 * PATCH /api/admin/hospitals/:id/approve
 * Approve hospital registration and accreditation
 */
const approveHospital = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid hospital ID format.' });
  }

  const hospital = await Hospital.findById(id);
  if (!hospital) {
    return res.status(404).json({ success: false, message: 'Hospital not found.' });
  }

  hospital.verificationStatus = 'approved';
  hospital.isApproved = true;
  await hospital.save({ validateBeforeSave: false });

  // Send approval email
  try {
    await sendHospitalApprovalEmail({
      email: hospital.email,
      hospitalName: hospital.hospitalName,
    });
  } catch (err) {
    console.error('Failed to send hospital approval email:', err.message);
  }

  return res.json({
    success: true,
    message: `Hospital "${hospital.hospitalName}" has been approved.`,
    hospital: hospital.toSafeObject(),
  });
});

/**
 * PATCH /api/admin/hospitals/:id/reject
 * Reject hospital application
 */
const rejectHospital = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body || {};

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid hospital ID format.' });
  }

  const hospital = await Hospital.findById(id);
  if (!hospital) {
    return res.status(404).json({ success: false, message: 'Hospital not found.' });
  }

  hospital.verificationStatus = 'rejected';
  hospital.isApproved = false;
  await hospital.save({ validateBeforeSave: false });

  // Send rejection email
  try {
    await sendHospitalRejectionEmail({
      email: hospital.email,
      hospitalName: hospital.hospitalName,
      reason,
    });
  } catch (err) {
    console.error('Failed to send hospital rejection email:', err.message);
  }

  return res.json({
    success: true,
    message: `Hospital "${hospital.hospitalName}" application has been rejected.`,
    hospital: hospital.toSafeObject(),
  });
});

/**
 * PATCH /api/admin/hospitals/:id/status
 * Toggle or update hospital account active/suspended state
 */
const updateHospitalStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (!isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid hospital ID format.' });
  }

  if (typeof isActive !== 'boolean') {
    return res.status(400).json({ success: false, message: 'isActive must be a boolean.' });
  }

  const hospital = await Hospital.findById(id);
  if (!hospital) {
    return res.status(404).json({ success: false, message: 'Hospital not found.' });
  }

  hospital.isActive = isActive;
  await hospital.save({ validateBeforeSave: false });

  return res.json({
    success: true,
    message: `Hospital ${hospital.hospitalName} is now ${isActive ? 'active' : 'suspended'}.`,
    hospital: hospital.toSafeObject(),
  });
});

module.exports = {
  getAdminStats,
  getAllUsers,
  getAllDoctors,
  getAllHospitals,
  getPendingHospitals,
  getAllAppointments,
  approveDoctor,
  rejectDoctor,
  approveHospital,
  rejectHospital,
  updateUserStatus,
  updateDoctorStatus,
  updateHospitalStatus,
};


