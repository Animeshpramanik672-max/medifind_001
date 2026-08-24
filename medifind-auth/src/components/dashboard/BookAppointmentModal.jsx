import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, FileText, Stethoscope, Loader } from 'lucide-react';
import { getDoctorSchedule, getDoctorAvailableDates } from '../../services/authService';
import Button from '../common/Button';
import './BookAppointmentModal.css';

const BookAppointmentModal = ({ doctor, onClose, onBook }) => {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm]     = useState({ date: '', timeSlot: '', reason: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Schedule-related state
  const [availableDates, setAvailableDates] = useState([]);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [datesLoading, setDatesLoading] = useState(true);

  // Fetch available dates on mount
  useEffect(() => {
    const fetchDates = async () => {
      setDatesLoading(true);
      try {
        const res = await getDoctorAvailableDates(doctor._id);
        if (res.success) {
          setAvailableDates(res.availableDates || []);
        }
      } catch (err) {
        console.error('Failed to fetch available dates:', err);
      } finally {
        setDatesLoading(false);
      }
    };
    fetchDates();
  }, [doctor._id]);

  // Fetch available slots when date changes
  useEffect(() => {
    if (!form.date) {
      setAvailableSlots([]);
      return;
    }
    const fetchSlots = async () => {
      setSlotsLoading(true);
      setForm(prev => ({ ...prev, timeSlot: '' })); // reset selected slot
      try {
        const res = await getDoctorSchedule(doctor._id, form.date);
        if (res.success) {
          setAvailableSlots(res.availableSlots || []);
        }
      } catch (err) {
        console.error('Failed to fetch slots:', err);
        setAvailableSlots([]);
      } finally {
        setSlotsLoading(false);
      }
    };
    fetchSlots();
  }, [form.date, doctor._id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    if (!form.date)     errs.date     = 'Please select a date.';
    if (!form.timeSlot) errs.timeSlot = 'Please select a time slot.';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) return setErrors(errs);
    setLoading(true);
    try {
      await onBook({ doctorId: doctor._id, ...form });
    } finally {
      setLoading(false);
    }
  };

  // Check if a date has available slots
  const isDateAvailable = (dateStr) => availableDates.includes(dateStr);

  return (
    <div className="bam-overlay" onClick={onClose}>
      <div className="bam-modal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="bam-header">
          <div className="bam-doctor-info">
            <div className="bam-doctor-avatar">
              {doctor.profilePhoto
                ? <img src={doctor.profilePhoto} alt={doctor.name} />
                : '👨‍⚕️'
              }
            </div>
            <div>
              <h3>Book Appointment</h3>
              <p><Stethoscope size={13} /> Dr. {doctor.name} — <span>{doctor.specialization}</span></p>
              {doctor.consultationFee > 0 && <p className="bam-fee">Fee: ₹{doctor.consultationFee}</p>}
            </div>
          </div>
          <button className="bam-close" onClick={onClose}><X size={20} /></button>
        </div>

        <form className="bam-form" onSubmit={handleSubmit} noValidate>

          {/* Available dates hint */}
          {!datesLoading && availableDates.length > 0 && (
            <div className="bam-dates-hint">
              <Calendar size={13} />
              <span>{availableDates.length} date{availableDates.length > 1 ? 's' : ''} available for booking</span>
            </div>
          )}

          {!datesLoading && availableDates.length === 0 && (
            <div className="bam-no-schedule">
              <div className="bam-no-schedule-icon">🗓️</div>
              <p><strong>No schedule available</strong></p>
              <p>This doctor hasn't set any available appointment dates yet. Please check back later.</p>
            </div>
          )}

          {datesLoading && (
            <div className="bam-loading-state">
              <Loader size={20} className="bam-spinner" />
              <span>Loading available dates...</span>
            </div>
          )}

          {/* Date */}
          {availableDates.length > 0 && (
            <>
              <div className="bam-group">
                <label className="bam-label required">Appointment Date</label>

                {/* Date chips for quick selection */}
                <div className="bam-date-chips">
                  {availableDates.slice(0, 14).map(dateStr => {
                    const dateObj = new Date(dateStr + 'T00:00:00');
                    const dayName = dateObj.toLocaleDateString('en-IN', { weekday: 'short' });
                    const dayNum = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        className={`bam-date-chip ${form.date === dateStr ? 'selected' : ''}`}
                        onClick={() => {
                          setForm(p => ({ ...p, date: dateStr }));
                          setErrors(p => ({ ...p, date: '' }));
                        }}
                      >
                        <span className="bam-date-chip-day">{dayName}</span>
                        <span className="bam-date-chip-num">{dayNum}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.date && <p className="bam-error">{errors.date}</p>}
              </div>

              {/* Time Slot */}
              <div className="bam-group">
                <label className="bam-label required">Time Slot</label>

                {!form.date && (
                  <p className="bam-select-date-hint">👆 Select a date first to see available slots</p>
                )}

                {form.date && slotsLoading && (
                  <div className="bam-loading-state small">
                    <Loader size={16} className="bam-spinner" />
                    <span>Loading slots...</span>
                  </div>
                )}

                {form.date && !slotsLoading && availableSlots.length === 0 && (
                  <div className="bam-no-slots">
                    <p>😔 No available slots for this date. Try another date.</p>
                  </div>
                )}

                {form.date && !slotsLoading && availableSlots.length > 0 && (
                  <div className="bam-slots">
                    {availableSlots.map(slot => (
                      <button
                        key={slot.time}
                        type="button"
                        className={`bam-slot ${form.timeSlot === slot.time ? 'selected' : ''}`}
                        onClick={() => { setForm(p => ({ ...p, timeSlot: slot.time })); setErrors(p => ({ ...p, timeSlot: '' })); }}
                      >
                        <Clock size={12} /> {slot.time}
                      </button>
                    ))}
                  </div>
                )}
                {errors.timeSlot && <p className="bam-error">{errors.timeSlot}</p>}
              </div>

              {/* Reason */}
              <div className="bam-group">
                <label className="bam-label">Reason / Symptoms <span className="bam-optional">(optional)</span></label>
                <div className="bam-input-wrapper">
                  <span className="bam-icon bam-icon-top"><FileText size={15} /></span>
                  <textarea name="reason" className="bam-input bam-textarea" rows={3}
                    placeholder="Briefly describe your symptoms or reason for visit..."
                    maxLength={500}
                    value={form.reason} onChange={handleChange} />
                </div>
              </div>

              <div className="bam-actions">
                <button type="button" className="bam-cancel-btn" onClick={onClose}>Cancel</button>
                <Button type="submit" variant="primary" loading={loading} size="md">
                  {loading ? 'Booking...' : 'Confirm Booking'}
                </Button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
};

export default BookAppointmentModal;
