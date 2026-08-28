import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { History, FileText, RotateCcw, Star, Calendar, Clock, MapPin, XCircle, CheckCircle } from 'lucide-react';
import AppointmentStatus from './AppointmentStatus';

const PastAppointments = ({
  appointments = [],
  onViewSlip,
  onBookAgain,
  onRateDoctor,
  onNavigateDoctors,
}) => {
  const [filter, setFilter] = useState('all'); // all | completed | cancelled

  const now = new Date().setHours(0, 0, 0, 0);

  // Past appointments are those that have date < today or status === 'cancelled' or status === 'completed'
  const pastList = appointments
    .filter(
      (a) =>
        a.status === 'cancelled' ||
        a.status === 'completed' ||
        new Date(a.date) < now
    )
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const filteredList = pastList.filter((a) => {
    if (filter === 'completed') return a.status === 'completed' || (a.status !== 'cancelled' && new Date(a.date) < now);
    if (filter === 'cancelled') return a.status === 'cancelled';
    return true;
  });

  if (pastList.length === 0) {
    return (
      <div className="appt-empty-state">
        <div className="appt-empty-icon-box">
          <History size={32} />
        </div>
        <h3>No Past Consultations</h3>
        <p>You have not completed any medical consultations yet. Your appointment history will appear here.</p>
        <button className="appt-btn-primary" onClick={onNavigateDoctors}>
          Find & Book a Doctor
        </button>
      </div>
    );
  }

  return (
    <div className="past-appointments-section">
      {/* Sub-filter tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button
          className={`booking-tab-btn ${filter === 'all' ? 'active' : ''}`}
          style={{ background: filter === 'all' ? 'var(--user-primary, #0284c7)' : '#f1f5f9', color: filter === 'all' ? '#fff' : '#475569' }}
          onClick={() => setFilter('all')}
        >
          All History ({pastList.length})
        </button>
        <button
          className={`booking-tab-btn ${filter === 'completed' ? 'active' : ''}`}
          style={{ background: filter === 'completed' ? '#059669' : '#f1f5f9', color: filter === 'completed' ? '#fff' : '#475569' }}
          onClick={() => setFilter('completed')}
        >
          Completed ({pastList.filter(a => a.status === 'completed' || (a.status !== 'cancelled' && new Date(a.date) < now)).length})
        </button>
        <button
          className={`booking-tab-btn ${filter === 'cancelled' ? 'active' : ''}`}
          style={{ background: filter === 'cancelled' ? '#dc2626' : '#f1f5f9', color: filter === 'cancelled' ? '#fff' : '#475569' }}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled ({pastList.filter(a => a.status === 'cancelled').length})
        </button>
      </div>

      {filteredList.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '2.5rem', color: '#64748b', background: '#f8fafc', borderRadius: '16px' }}>
          No consultations match this filter.
        </div>
      ) : (
        <div className="appt-multi-list">
          {filteredList.map((appt) => {
            const doc = appt.doctor || {};
            const isCancelled = appt.status === 'cancelled';

            return (
              <motion.div
                key={appt._id}
                className="appt-compact-row-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ opacity: isCancelled ? 0.8 : 1 }}
              >
                {/* Doctor Avatar */}
                <img
                  src={
                    doc.profilePhoto ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      doc.name || 'Dr'
                    )}&background=0284c7&color=fff`
                  }
                  alt={doc.name}
                  className="appt-compact-doc-avatar"
                  style={{ filter: isCancelled ? 'grayscale(0.5)' : 'none' }}
                />

                {/* Doctor info */}
                <div>
                  <h4 style={{ margin: '0 0 2px', fontSize: '1rem', color: '#0f172a' }}>
                    Dr. {doc.name}
                  </h4>
                  <span style={{ fontSize: '0.8rem', color: '#0284c7', fontWeight: 600 }}>
                    {doc.specialization || 'Medical Specialist'}
                  </span>
                  {doc.hospitalName && (
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                      🏥 {doc.hospitalName}
                    </p>
                  )}
                  {appt.reason && (
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#475569' }}>
                      <strong>Reason:</strong> {appt.reason}
                    </p>
                  )}
                  {appt.cancellationReason && (
                    <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#dc2626' }}>
                      <strong>Cancelled:</strong> {appt.cancellationReason}
                    </p>
                  )}
                </div>

                {/* Date & Status */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                    📅 {new Date(appt.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#64748b' }}>🕒 {appt.timeSlot}</span>
                  <AppointmentStatus status={isCancelled ? 'cancelled' : 'completed'} />
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {!isCancelled && (
                    <button
                      className="appt-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      onClick={() => onViewSlip(appt)}
                    >
                      <FileText size={13} />
                      <span>View Slip</span>
                    </button>
                  )}

                  <button
                    className="appt-btn-primary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => onBookAgain(doc)}
                  >
                    <RotateCcw size={13} />
                    <span>Book Again</span>
                  </button>

                  {!isCancelled && (
                    <button
                      className="appt-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem', color: '#f59e0b', borderColor: '#fde68a' }}
                      onClick={() => onRateDoctor(doc)}
                    >
                      <Star size={13} fill="#f59e0b" color="#f59e0b" />
                      <span>Review</span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PastAppointments;
