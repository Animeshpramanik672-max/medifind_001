const express = require('express');
const {
  bookAppointment,
  getUserAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  getDoctorAnalytics,
  getDoctorActivities,
  cancelUserAppointment,
  rescheduleUserAppointment,
} = require('../controllers/appointmentController');
const { protect, doctorOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// User: book appointment
router.post('/', protect, bookAppointment);

// User: view own appointments
router.get('/my', protect, getUserAppointments);

// User: cancel own appointment
router.patch('/user/:id/cancel', protect, cancelUserAppointment);

// User: reschedule own appointment
router.patch('/user/:id/reschedule', protect, rescheduleUserAppointment);

// Doctor: view appointments assigned to them
router.get('/doctor', protect, doctorOnly, getDoctorAppointments);

// Doctor: analytics telemetry & activity stream
router.get('/doctor/analytics', protect, doctorOnly, getDoctorAnalytics);
router.get('/doctor/activities', protect, doctorOnly, getDoctorActivities);

// Doctor: confirm or cancel appointment
router.patch('/:id/status', protect, doctorOnly, updateAppointmentStatus);

module.exports = router;
