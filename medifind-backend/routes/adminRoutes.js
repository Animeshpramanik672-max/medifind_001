const express = require('express');
const {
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
  getAdminAnalytics,
  getAdminActivityLogs,
  getSystemHealthStatus,
  getAllAdmins,
  createAdmin,
  updateAdminStatus,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Enforce admin authentication and authorization on all admin management routes
router.use(protect);
router.use(authorize('admin'));

// Analytics, Activity & Overview
router.get('/stats', getAdminStats);
router.get('/analytics', getAdminAnalytics);
router.get('/activities', getAdminActivityLogs);
router.get('/health', getSystemHealthStatus);

// Directory Management
router.get('/users', getAllUsers);
router.get('/doctors', getAllDoctors);
router.get('/hospitals', getAllHospitals);
router.get('/hospitals/pending', getPendingHospitals);
router.get('/appointments', getAllAppointments);


// Doctor Approvals & Actions
router.patch('/doctors/:id/approve', approveDoctor);
router.patch('/doctors/:id/reject', rejectDoctor);

// Hospital Approvals & Actions
router.patch('/hospitals/:id/approve', approveHospital);
router.patch('/hospitals/:id/reject', rejectHospital);

// Account Status Management (Activate / Suspend)
router.patch('/users/:id/status', updateUserStatus);
router.patch('/doctors/:id/status', updateDoctorStatus);
router.patch('/hospitals/:id/status', updateHospitalStatus);

// Administrator Team Management (Create & Manage Admins)
router.get('/admins', getAllAdmins);
router.post('/admins', createAdmin);
router.patch('/admins/:id/status', updateAdminStatus);

module.exports = router;

