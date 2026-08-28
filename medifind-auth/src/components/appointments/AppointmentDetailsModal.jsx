import React from 'react';
import { motion } from 'framer-motion';
import { X, Printer, Calendar, Clock, MapPin, Phone, ShieldCheck, User, CreditCard, Stethoscope } from 'lucide-react';
import AppointmentStatus from './AppointmentStatus';

const AppointmentDetailsModal = ({ appointment, user, onClose }) => {
  if (!appointment) return null;

  const doctor = appointment.doctor || {};
  const isConfirmed = appointment.status === 'confirmed';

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
        <div className="appt-modal-header">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#0284c7', fontWeight: 800 }}>
              Medi<span style={{ color: '#0d9488' }}>Find</span>
            </h3>
            <small style={{ color: '#64748b', fontWeight: 600 }}>Medical Consultation Voucher</small>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AppointmentStatus status={appointment.status} />
            <button className="appt-modal-close-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="appt-modal-body">
          {/* Reference Line */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '8px 12px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '1rem', fontSize: '0.82rem' }}>
            <span style={{ color: '#64748b' }}>Appointment Reference ID:</span>
            <code style={{ background: '#fff', border: '1px solid #cbd5e1', padding: '2px 8px', borderRadius: '6px', color: '#0284c7', fontWeight: 700, fontFamily: 'monospace' }}>
              MF-{appointment._id.slice(-6).toUpperCase()}
            </code>
          </div>

          {/* Doctor Info Card */}
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', background: '#f1f5f9', padding: '1rem', borderRadius: '12px', marginBottom: '1.25rem' }}>
            <img
              src={
                doctor.profilePhoto ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name || 'Dr')}&background=0284c7&color=fff`
              }
              alt={doctor.name}
              style={{ width: '56px', height: '56px', borderRadius: '12px', objectFit: 'cover', border: '2px solid #0284c7' }}
            />
            <div>
              <h4 style={{ margin: '0 0 2px', fontSize: '1.1rem', color: '#0f172a' }}>Dr. {doctor.name}</h4>
              <span style={{ background: 'rgba(13,148,136,0.1)', color: '#0d9488', fontSize: '0.75rem', fontWeight: 700, padding: '2px 8px', borderRadius: '6px' }}>
                {doctor.specialization || 'Medical Specialist'}
              </span>
              {doctor.hospitalName && (
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748b' }}>🏥 {doctor.hospitalName}</p>
              )}
            </div>
          </div>

          {/* Timing & Patient Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', fontWeight: 700 }}>
                Consultation Date
              </span>
              <strong style={{ color: '#0f172a', display: 'block', marginTop: '2px' }}>
                📅 {new Date(appointment.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </strong>
            </div>

            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', fontWeight: 700 }}>
                Reserved Slot
              </span>
              <strong style={{ color: '#0f172a', display: 'block', marginTop: '2px' }}>
                🕒 {appointment.timeSlot}
              </strong>
            </div>

            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', fontWeight: 700 }}>
                Patient Name
              </span>
              <strong style={{ color: '#0f172a', display: 'block', marginTop: '2px' }}>
                👤 {user?.name || 'Patient'}
              </strong>
            </div>

            <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
              <span style={{ color: '#64748b', fontSize: '0.72rem', display: 'block', textTransform: 'uppercase', fontWeight: 700 }}>
                Consultation Fee
              </span>
              <strong style={{ color: '#059669', display: 'block', marginTop: '2px' }}>
                💰 ₹{doctor.consultationFee || 0}
              </strong>
            </div>
          </div>

          {appointment.reason && (
            <div style={{ background: '#fffbeb', border: '1px solid #fef3c7', padding: '0.75rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.82rem', color: '#92400e' }}>
              <strong>Reason for Visit:</strong> {appointment.reason}
            </div>
          )}

          <div style={{ fontSize: '0.76rem', color: '#64748b', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', lineHeight: '1.4' }}>
            💡 <em>Please arrive 10-15 minutes prior to your time slot. Present this digital confirmation or reference code at the clinic reception.</em>
          </div>
        </div>

        <div className="appt-modal-footer">
          <button className="appt-btn-secondary" onClick={onClose}>
            Close
          </button>
          <button
            className="appt-btn-primary"
            onClick={() => window.print()}
          >
            <Printer size={15} />
            <span>Print Slip / PDF</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AppointmentDetailsModal;
