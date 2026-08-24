const Schedule = require('../models/Schedule');
const Appointment = require('../models/Appointment');

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ─── 1. CREATE OR UPDATE SCHEDULE (Doctor only) ───────────────
const createOrUpdateSchedule = asyncHandler(async (req, res) => {
  const { date, timeSlots } = req.body;
  const doctorId = req.user._id;

  if (!date || !timeSlots || !Array.isArray(timeSlots) || timeSlots.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Date and at least one time slot are required.',
    });
  }

  // Validate date is not in the past
  const scheduleDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (scheduleDate < today) {
    return res.status(400).json({
      success: false,
      message: 'Cannot create a schedule for a past date.',
    });
  }

  // Format slots: accept either ["10:00 AM", ...] or [{ time: "10:00 AM" }, ...]
  const formattedSlots = timeSlots.map((slot) => {
    if (typeof slot === 'string') return { time: slot, isBooked: false };
    return { time: slot.time, isBooked: slot.isBooked || false };
  });

  // Check if a schedule already exists for this doctor+date
  let schedule = await Schedule.findOne({ doctor: doctorId, date });

  if (schedule) {
    // Merge: keep booked status for existing slots, add new ones
    const existingMap = {};
    schedule.timeSlots.forEach((s) => {
      existingMap[s.time] = s.isBooked;
    });

    const mergedSlots = formattedSlots.map((s) => ({
      time: s.time,
      isBooked: existingMap[s.time] !== undefined ? existingMap[s.time] : false,
    }));

    schedule.timeSlots = mergedSlots;
    await schedule.save();
  } else {
    schedule = await Schedule.create({
      doctor: doctorId,
      date,
      timeSlots: formattedSlots,
    });
  }

  return res.status(201).json({
    success: true,
    message: 'Schedule saved successfully!',
    schedule,
  });
});

// ─── 2. GET MY SCHEDULES (Doctor only) ────────────────────────
const getMySchedules = asyncHandler(async (req, res) => {
  const doctorId = req.user._id;

  // Only return schedules from today onwards
  const today = new Date().toISOString().split('T')[0];

  const schedules = await Schedule.find({
    doctor: doctorId,
    date: { $gte: today },
  }).sort({ date: 1 });

  return res.json({ success: true, count: schedules.length, schedules });
});

// ─── 3. GET DOCTOR SCHEDULE (Public — for users booking) ──────
const getDoctorSchedule = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { date } = req.query;

  if (!date) {
    return res.status(400).json({
      success: false,
      message: 'Date query parameter is required. Example: ?date=2026-08-25',
    });
  }

  const schedule = await Schedule.findOne({ doctor: doctorId, date });

  if (!schedule) {
    return res.json({
      success: true,
      schedule: null,
      availableSlots: [],
      message: 'No schedule found for this date.',
    });
  }

  // Filter to only available (not booked) slots
  const availableSlots = schedule.timeSlots.filter((s) => !s.isBooked);

  return res.json({
    success: true,
    schedule,
    availableSlots,
  });
});

// ─── 4. GET DOCTOR AVAILABLE DATES (Public) ───────────────────
const getDoctorAvailableDates = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const today = new Date().toISOString().split('T')[0];

  const schedules = await Schedule.find({
    doctor: doctorId,
    date: { $gte: today },
  })
    .select('date timeSlots')
    .sort({ date: 1 });

  // Only include dates that have at least one un-booked slot
  const availableDates = schedules
    .filter((s) => s.timeSlots.some((slot) => !slot.isBooked))
    .map((s) => s.date);

  return res.json({ success: true, availableDates });
});

// ─── 5. DELETE SCHEDULE (Doctor only) ─────────────────────────
const deleteSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const doctorId = req.user._id;

  const schedule = await Schedule.findOne({ _id: id, doctor: doctorId });
  if (!schedule) {
    return res.status(404).json({ success: false, message: 'Schedule not found.' });
  }

  // Check if any slots are already booked
  const bookedSlots = schedule.timeSlots.filter((s) => s.isBooked);
  if (bookedSlots.length > 0) {
    return res.status(400).json({
      success: false,
      message: `Cannot delete — ${bookedSlots.length} slot(s) already booked. Cancel those appointments first.`,
    });
  }

  await Schedule.deleteOne({ _id: id });
  return res.json({ success: true, message: 'Schedule deleted.' });
});

module.exports = {
  createOrUpdateSchedule,
  getMySchedules,
  getDoctorSchedule,
  getDoctorAvailableDates,
  deleteSchedule,
};
