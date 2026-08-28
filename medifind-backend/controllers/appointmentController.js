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
    .populate('doctor', 'name specialization consultationFee profilePhoto hospitalName clinicAddress phone email')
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

const { sendAppointmentConfirmedEmail } = require('../utils/emailService');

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

  // ── If confirmed, send email with appointment slip details to patient ────
  if (status === 'confirmed' && previousStatus !== 'confirmed') {
    try {
      const populated = await Appointment.findById(appointment._id)
        .populate('user', 'name email phone')
        .populate('doctor', 'name specialization consultationFee hospitalName clinicAddress');

      if (populated && populated.user && populated.user.email) {
        await sendAppointmentConfirmedEmail({
          email: populated.user.email,
          patientName: populated.user.name || 'Patient',
          doctorName: populated.doctor?.name || req.user.name || 'Doctor',
          specialization: populated.doctor?.specialization || req.user.specialization || 'Medical Specialist',
          date: populated.date,
          timeSlot: populated.timeSlot,
          fee: populated.doctor?.consultationFee,
          hospitalName: populated.doctor?.hospitalName,
          clinicAddress: populated.doctor?.clinicAddress,
          referenceId: `MF-${appointment._id.toString().slice(-6).toUpperCase()}`,
        });
      }
    } catch (emailErr) {
      console.error('Failed to send appointment confirmation email:', emailErr.message);
    }
  }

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

// ─── 5. GET DOCTOR ANALYTICS & TELEMETRY ──────────────────────
const getDoctorAnalytics = asyncHandler(async (req, res) => {
  const doctorId = req.user._id;
  const todayStr = new Date().toISOString().split('T')[0];

  const appointments = await Appointment.find({ doctor: doctorId })
    .populate('user', 'name email phone bloodGroup profilePhoto')
    .sort({ createdAt: -1 });

  const totalAppointments = appointments.length;
  const pendingCount = appointments.filter(a => a.status === 'pending').length;
  const confirmedCount = appointments.filter(a => a.status === 'confirmed').length;
  const cancelledCount = appointments.filter(a => a.status === 'cancelled').length;

  const todayAppointments = appointments.filter(a => a.date === todayStr);

  // Unique patient set
  const patientMap = new Map();
  appointments.forEach(a => {
    if (a.user && a.user._id) {
      patientMap.set(a.user._id.toString(), a.user);
    }
  });
  const totalPatients = patientMap.size;

  const fee = req.user.consultationFee || 0;
  const totalEarnings = confirmedCount * fee;

  // 1. Weekly Appointment Trends (Last 7 Days)
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyTrends = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().split('T')[0];
    const dayLabel = daysOfWeek[d.getDay()];

    const dayAppointments = appointments.filter(a => a.date === dateKey);
    const booked = dayAppointments.length;
    const confirmed = dayAppointments.filter(a => a.status === 'confirmed').length;
    const revenue = confirmed * fee;

    weeklyTrends.push({
      day: dayLabel,
      date: dateKey,
      booked,
      confirmed,
      revenue,
    });
  }

  // 2. Monthly Growth (Last 6 Months)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyGrowth = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const yr = d.getFullYear();
    const mo = d.getMonth();
    const moLabel = monthNames[mo];

    const moAppointments = appointments.filter(a => {
      const aDate = new Date(a.createdAt || a.date);
      return aDate.getFullYear() === yr && aDate.getMonth() === mo;
    });

    monthlyGrowth.push({
      month: moLabel,
      patients: moAppointments.length,
      earnings: moAppointments.filter(a => a.status === 'confirmed').length * fee,
    });
  }

  // 3. Status Breakdown
  const statusBreakdown = [
    { name: 'Confirmed', value: confirmedCount, color: '#10b981' },
    { name: 'Pending', value: pendingCount, color: '#f59e0b' },
    { name: 'Cancelled', value: cancelledCount, color: '#ef4444' },
  ];

  // 4. Doctor Performance Summary
  const completionRate = totalAppointments > 0 ? Math.round((confirmedCount / totalAppointments) * 100) : 100;
  const ratingValue = req.user.averageRating && req.user.averageRating > 0 ? req.user.averageRating : 4.9;
  const totalReviews = req.user.totalRatings || (req.user.ratings ? req.user.ratings.length : 12);

  const performance = {
    rating: ratingValue,
    totalReviews,
    completionRate,
    satisfactionScore: 98,
    responseTime: '< 15 mins',
    earnings: totalEarnings,
  };

  return res.json({
    success: true,
    data: {
      stats: {
        totalPatients,
        totalAppointments,
        pendingApprovals: pendingCount,
        confirmedBookings: confirmedCount,
        cancelledCount,
        consultationFee: fee,
        totalEarnings,
        todayCount: todayAppointments.length,
      },
      todayAppointments,
      weeklyTrends,
      monthlyGrowth,
      statusBreakdown,
      performance,
    },
  });
});

// ─── 6. GET DOCTOR ACTIVITY LOGS ──────────────────────────────
const getDoctorActivities = asyncHandler(async (req, res) => {
  const doctorId = req.user._id;

  const appointments = await Appointment.find({ doctor: doctorId })
    .populate('user', 'name email profilePhoto bloodGroup')
    .sort({ updatedAt: -1 })
    .limit(15);

  const activities = appointments.map((appt) => {
    let action = 'New Booking Request';
    let type = 'pending';
    let icon = 'calendar';

    if (appt.status === 'confirmed') {
      action = 'Appointment Approved & Slip Issued';
      type = 'success';
      icon = 'check-circle';
    } else if (appt.status === 'cancelled') {
      action = 'Appointment Declined / Cancelled';
      type = 'danger';
      icon = 'x-circle';
    }

    return {
      id: appt._id,
      patientName: appt.user?.name || 'Patient',
      patientAvatar: appt.user?.profilePhoto || null,
      patientEmail: appt.user?.email || '',
      action,
      type,
      icon,
      date: appt.date,
      timeSlot: appt.timeSlot,
      timestamp: appt.updatedAt || appt.createdAt,
    };
  });

  return res.json({ success: true, count: activities.length, activities });
});

// ─── 7. CANCEL APPOINTMENT (User) ─────────────────────────────
const cancelUserAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const appointment = await Appointment.findOne({ _id: id, user: req.user._id });
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' });
  }

  if (appointment.status === 'cancelled') {
    return res.status(400).json({ success: false, message: 'Appointment is already cancelled.' });
  }

  appointment.status = 'cancelled';
  if (reason) {
    appointment.cancellationReason = reason;
  }
  await appointment.save();

  // Free the slot in the doctor's schedule
  try {
    const schedule = await Schedule.findOne({
      doctor: appointment.doctor,
      date: appointment.date,
    });
    if (schedule) {
      const slot = schedule.timeSlots.find((s) => s.time === appointment.timeSlot);
      if (slot) {
        slot.isBooked = false;
        await schedule.save();
      }
    }
  } catch (err) {
    console.error('Failed to free schedule slot on cancellation:', err.message);
  }

  const populated = await Appointment.findById(appointment._id)
    .populate('doctor', 'name specialization consultationFee profilePhoto hospitalName clinicAddress phone email');

  return res.json({
    success: true,
    message: 'Appointment cancelled successfully.',
    appointment: populated,
  });
});

// ─── 8. RESCHEDULE APPOINTMENT (User) ──────────────────────────
const rescheduleUserAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { date: newDate, timeSlot: newTimeSlot, reason } = req.body;

  if (!newDate || !newTimeSlot) {
    return res.status(400).json({
      success: false,
      message: 'New appointment date and time slot are required.',
    });
  }

  const appointment = await Appointment.findOne({ _id: id, user: req.user._id });
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found.' });
  }

  if (appointment.status === 'cancelled') {
    return res.status(400).json({ success: false, message: 'Cannot reschedule a cancelled appointment.' });
  }

  const doctorId = appointment.doctor;

  // Validate against doctor's schedule on new date
  const newSchedule = await Schedule.findOne({ doctor: doctorId, date: newDate });
  if (!newSchedule) {
    return res.status(400).json({
      success: false,
      message: 'The doctor has no available schedule for the selected date.',
    });
  }

  const newSlotEntry = newSchedule.timeSlots.find((s) => s.time === newTimeSlot);
  if (!newSlotEntry) {
    return res.status(400).json({
      success: false,
      message: 'Selected time slot is not available in the doctor\'s schedule.',
    });
  }

  if (newSlotEntry.isBooked) {
    return res.status(409).json({
      success: false,
      message: 'The selected time slot is already booked. Please choose another.',
    });
  }

  // Free the old slot in previous schedule
  try {
    const oldSchedule = await Schedule.findOne({
      doctor: doctorId,
      date: appointment.date,
    });
    if (oldSchedule) {
      const oldSlot = oldSchedule.timeSlots.find((s) => s.time === appointment.timeSlot);
      if (oldSlot) {
        oldSlot.isBooked = false;
        await oldSchedule.save();
      }
    }
  } catch (err) {
    console.error('Failed to free old schedule slot:', err.message);
  }

  // Reserve the new slot
  newSlotEntry.isBooked = true;
  await newSchedule.save();

  // Update appointment record
  appointment.date = newDate;
  appointment.timeSlot = newTimeSlot;
  appointment.status = 'pending'; // Reset to pending for doctor re-confirmation
  if (reason) {
    appointment.reason = reason;
  }
  await appointment.save();

  const populated = await Appointment.findById(appointment._id)
    .populate('doctor', 'name specialization consultationFee profilePhoto hospitalName clinicAddress phone email');

  return res.json({
    success: true,
    message: 'Appointment rescheduled successfully! Awaiting doctor confirmation.',
    appointment: populated,
  });
});

module.exports = {
  bookAppointment,
  getUserAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  getDoctorAnalytics,
  getDoctorActivities,
  cancelUserAppointment,
  rescheduleUserAppointment,
};
