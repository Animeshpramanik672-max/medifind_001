const express = require('express');
const {
  createOrUpdateSchedule,
  getMySchedules,
  getDoctorSchedule,
  getDoctorAvailableDates,
  deleteSchedule,
} = require('../controllers/scheduleController');
const { protect, doctorOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Doctor: create or update a schedule for a specific date
router.post('/', protect, doctorOnly, createOrUpdateSchedule);

// Doctor: view own upcoming schedules
router.get('/my', protect, doctorOnly, getMySchedules);

// Public: get a doctor's available slots for a specific date
router.get('/doctor/:doctorId', getDoctorSchedule);

// Public: get all dates a doctor has available slots
router.get('/doctor/:doctorId/dates', getDoctorAvailableDates);

// Doctor: delete a schedule
router.delete('/:id', protect, doctorOnly, deleteSchedule);

module.exports = router;
