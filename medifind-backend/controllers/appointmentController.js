const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Schedule = require('../models/Schedule');

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// ─── 1. BOOK APPOINTMENT (User only) ──────────────────────────
const bookAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, timeSlot, reason } = req.body;

  if (!doctorId || !date || !timeSlot) {
    return res.status(400).json({
      success: false,
      message: 'Doctor, date and time slot are required.',
    });
  }

  // Check doctor exists and has a complete profile
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isProfileComplete) {
    return res.status(404).json({ success: false, message: 'Doctor not found.' });
  }

  // ── Validate against doctor's schedule ──────────────────────
  const schedule = await Schedule.findOne({ doctor: doctorId, date });
  if (!schedule) {
    return res.status(400).json({
      success: false,
      message: 'The doctor has no available schedule for this date.',
    });
  }

  const slotEntry = schedule.timeSlots.find((s) => s.time === timeSlot);
  if (!slotEntry) {
    return res.status(400).json({
      success: false,
      message: 'This time slot is not available in the doctor\'s schedule.',
    });
  }

  if (slotEntry.isBooked) {
    return res.status(409).json({
      success: false,
      message: 'This time slot is already booked. Please choose another.',
    });
  }

  // Prevent double-booking (extra safety)
  const conflict = await Appointment.findOne({
    doctor: doctorId,
    date,
    timeSlot,
    status: { $ne: 'cancelled' },
  });
  if (conflict) {
    return res.status(409).json({
      success: false,
      message: 'This time slot is already booked. Please choose another.',
    });
  }

  // ── Create appointment ──────────────────────────────────────
  const appointment = await Appointment.create({
    user: req.user._id,
    doctor: doctorId,
    date,
    timeSlot,
    reason: reason || '',
  });

  // ── Mark slot as booked in the schedule ─────────────────────
  slotEntry.isBooked = true;
  await schedule.save();

  const populated = await appointment.populate([
    { path: 'doctor', select: 'name specialization consultationFee profilePhoto' },
    { path: 'user',   select: 'name email phone bloodGroup profilePhoto' },
  ]);

  return res.status(201).json({
    success: true,
    message: 'Appointment booked successfully!',
    appointment: populated,
  });
});

// ─── 2. GET USER'S OWN APPOINTMENTS ───────────────────────────
const getUserAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ user: req.user._id })
    .populate('doctor', 'name specialization consultationFee profilePhoto hospitalName clinicAddress')
    .sort({ date: 1, timeSlot: 1 });

  return res.json({ success: true, count: appointments.length, appointments });
});

// ─── 3. GET DOCTOR'S APPOINTMENTS ─────────────────────────────
const getDoctorAppointments = asyncHandler(async (req, res) => {
  const appointments = await Appointment.find({ doctor: req.user._id })
    .populate('user', 'name email phone gender profilePhoto bloodGroup dob address isAccountVerified createdAt')
    .sort({ date: 1, timeSlot: 1 });

  return res.json({ success: true, count: appointments.length, appointments });
});

// ─── 4. UPDATE APPOINTMENT STATUS (Doctor only) ───────────────
const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['confirmed', 'cancelled'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }

  const appointment = await Appointment.findOne({ _id: id, doctor: req.user._id });
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' });
  }

  const previousStatus = appointment.status;
  appointment.status = status;
  await appointment.save();

  // ── If cancelling, free the slot in the schedule ────────────
  if (status === 'cancelled' && previousStatus !== 'cancelled') {
    const schedule = await Schedule.findOne({
      doctor: req.user._id,
      date: appointment.date,
    });
    if (schedule) {
      const slot = schedule.timeSlots.find((s) => s.time === appointment.timeSlot);
      if (slot) {
        slot.isBooked = false;
        await schedule.save();
      }
    }
  }

  return res.json({
    success: true,
    message: `Appointment ${status}.`,
    appointment,
  });
});

module.exports = {
  bookAppointment,
  getUserAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
};
