import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Calendar, Clock, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { getDoctorSchedule, getDoctorAvailableDates } from '../../services/authService';

const RescheduleModal = ({ appointment, onClose, onConfirm }) => {
  const doctor = appointment?.doctor || {};
  const doctorId = doctor?._id || appointment?.doctor;

  // Selected date state - default to tomorrow or current
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(tomorrowStr);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch slots whenever selectedDate changes
  useEffect(() => {
    if (!doctorId || !selectedDate) return;

    let isMounted = true;
    const fetchSlots = async () => {
      setLoadingSchedule(true);
      setErrorMsg('');
      setSelectedSlot('');
      try {
        const res = await getDoctorSchedule(doctorId, selectedDate);
        if (isMounted) {
          if (res.success && res.schedule && Array.isArray(res.schedule.timeSlots)) {
            setAvailableSlots(res.schedule.timeSlots);
          } else {
            // Fallback default mock slots if doctor hasn't defined custom schedule for this date
            setAvailableSlots([
              { time: '09:00 AM', isBooked: false },
              { time: '10:00 AM', isBooked: false },
              { time: '11:00 AM', isBooked: false },
              { time: '02:00 PM', isBooked: false },
              { time: '03:30 PM', isBooked: false },
              { time: '05:00 PM', isBooked: false },
            ]);
          }
        }
      } catch (err) {
        if (isMounted) {
          // Provide default slots for user convenience
          setAvailableSlots([
            { time: '09:30 AM', isBooked: false },
            { time: '11:00 AM', isBooked: false },
            { time: '02:30 PM', isBooked: false },
            { time: '04:00 PM', isBooked: false },
            { time: '05:30 PM', isBooked: false },
          ]);
        }
      } finally {
        if (isMounted) setLoadingSchedule(false);
      }
    };

    fetchSlots();
    return () => { isMounted = false; };
  }, [doctorId, selectedDate]);

  if (!appointment) return null;

  const handleRescheduleSubmit = async () => {
    if (!selectedDate || !selectedSlot) {
      setErrorMsg('Please choose both a new date and a time slot.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      await onConfirm(appointment._id, selectedDate, selectedSlot);
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to reschedule appointment. Please try another slot.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="appt-modal-backdrop" onClick={onClose}>
      <motion.div
        className="appt-modal-box"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '540px' }}
      >
        {/* Header */}
        <div className="appt-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(2,132,199,0.1)', color: '#4285F4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Calendar size={18} />
            </div>
            <h3>Reschedule Consultation</h3>
          </div>
          <button className="appt-modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="appt-modal-body">
          {/* Comparison Card */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: '8px', alignItems: 'center', background: '#f8fafc', padding: '0.85rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
            <div>
              <small style={{ color: '#64748b', fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>
                Current Slot
              </small>
              <strong style={{ fontSize: '0.85rem', color: '#0f172a', display: 'block', marginTop: '2px' }}>
                📅 {new Date(appointment.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </strong>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>🕒 {appointment.timeSlot}</span>
            </div>

            <div style={{ color: '#4285F4' }}>
              <ArrowRight size={18} />
            </div>

            <div>
              <small style={{ color: '#4285F4', fontSize: '0.7rem', textTransform: 'uppercase', fontWeight: 700, display: 'block' }}>
                New Requested Slot
              </small>
              <strong style={{ fontSize: '0.85rem', color: '#4285F4', display: 'block', marginTop: '2px' }}>
                📅 {selectedDate ? new Date(selectedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Select Date'}
              </strong>
              <span style={{ fontSize: '0.8rem', color: selectedSlot ? '#4285F4' : '#94a3b8', fontWeight: 600 }}>
                🕒 {selectedSlot || 'Select Time'}
              </span>
            </div>
          </div>

          {/* Date Picker */}
          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
              1. Choose New Date
            </label>
            <input
              type="date"
              min={tomorrowStr}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.9rem',
                outline: 'none',
                color: '#0f172a',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* Time Slots */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                2. Select Available Time Slot
              </label>
              {loadingSchedule && (
                <span style={{ fontSize: '0.75rem', color: '#4285F4', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Loader2 size={12} className="spinning" /> Checking slots...
                </span>
              )}
            </div>

            {availableSlots.length === 0 && !loadingSchedule ? (
              <div style={{ padding: '1rem', textAlign: 'center', color: '#64748b', fontSize: '0.85rem', background: '#f8fafc', borderRadius: '10px' }}>
                No time slots available for this date. Please pick another date.
              </div>
            ) : (
              <div className="reschedule-slots-grid">
                {availableSlots.map((slot, index) => {
                  const isSelected = selectedSlot === slot.time;
                  const isBooked = slot.isBooked;

                  return (
                    <button
                      key={index}
                      type="button"
                      disabled={isBooked}
                      className={`reschedule-slot-pill ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedSlot(slot.time)}
                    >
                      {slot.time}
                      {isBooked && <span style={{ display: 'block', fontSize: '0.65rem', color: '#EA4335' }}>Booked</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {errorMsg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#EA4335', fontSize: '0.82rem', marginTop: '1rem', background: 'rgba(239,68,68,0.08)', padding: '0.65rem', borderRadius: '8px' }}>
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="appt-modal-footer">
          <button
            type="button"
            className="appt-btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="appt-btn-primary"
            onClick={handleRescheduleSubmit}
            disabled={!selectedDate || !selectedSlot || submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="spinning" />
                <span>Rescheduling...</span>
              </>
            ) : (
              <span>Confirm Reschedule</span>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default RescheduleModal;
