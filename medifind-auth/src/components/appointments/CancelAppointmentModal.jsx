import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, X, Loader2 } from 'lucide-react';

const CancelAppointmentModal = ({ appointment, onClose, onConfirm }) => {
  const [reason, setReason] = useState('Schedule conflict');
  const [customReason, setCustomReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!appointment) return null;

  const doctor = appointment.doctor || {};

  const reasonsList = [
    'Schedule conflict / Work commitment',
    'Found earlier appointment with another specialist',
    'Symptoms resolved / Feeling better',
    'Personal / Family emergency',
    'Unable to travel to clinic',
    'Other reason',
  ];

  const handleConfirmCancel = async () => {
    setSubmitting(true);
    const finalReason = reason === 'Other reason' && customReason.trim() ? customReason : reason;
    try {
      await onConfirm(appointment._id, finalReason);
      onClose();
    } catch (err) {
      console.error('Failed to cancel appointment:', err);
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
        style={{ maxWidth: '480px' }}
      >
        <div className="appt-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(239,68,68,0.12)', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={18} />
            </div>
            <h3>Cancel Appointment?</h3>
          </div>
          <button className="appt-modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="appt-modal-body">
          <p style={{ margin: '0 0 1rem', fontSize: '0.92rem', color: '#475569', lineHeight: '1.5' }}>
            Are you sure you want to cancel your consultation with{' '}
            <strong style={{ color: '#0f172a' }}>Dr. {doctor.name || 'the doctor'}</strong> on{' '}
            <strong style={{ color: '#0f172a' }}>
              {new Date(appointment.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </strong>{' '}
            at <strong style={{ color: '#0f172a' }}>{appointment.timeSlot}</strong>?
          </p>

          <div style={{ background: '#fffbeb', border: '1px solid #fef3c7', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.8rem', color: '#92400e', marginBottom: '1.25rem', lineHeight: '1.4' }}>
            ⚠️ <em>Your reserved time slot will be released for other patients immediately.</em>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', marginBottom: '6px' }}>
              Reason for Cancellation (Optional)
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid #cbd5e1',
                fontSize: '0.88rem',
                outline: 'none',
                color: '#0f172a',
                background: '#fff',
                boxSizing: 'border-box'
              }}
            >
              {reasonsList.map((r, i) => (
                <option key={i} value={r}>{r}</option>
              ))}
            </select>

            {reason === 'Other reason' && (
              <textarea
                placeholder="Please describe reason..."
                rows={2}
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                style={{
                  width: '100%',
                  marginTop: '8px',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            )}
          </div>
        </div>

        <div className="appt-modal-footer">
          <button
            type="button"
            className="appt-btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Keep Appointment
          </button>
          <button
            type="button"
            className="appt-btn-danger"
            style={{ background: '#dc2626', color: '#ffffff', border: 'none' }}
            onClick={handleConfirmCancel}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="spinning" />
                <span>Cancelling...</span>
              </>
            ) : (
              <span>Cancel Appointment</span>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default CancelAppointmentModal;
