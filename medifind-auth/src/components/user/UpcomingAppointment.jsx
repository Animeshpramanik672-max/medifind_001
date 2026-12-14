import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, CheckCircle, AlertCircle, FileText, ArrowRight, ShieldCheck, Stethoscope } from 'lucide-react';
import TiltCard from './TiltCard';

const UpcomingAppointment = ({
  appointments = [],
  onNavigateAppointments,
  onNavigateDoctors,
  onViewSlip,
  onCancelAppt
}) => {
  // Find next pending or confirmed upcoming appointment
  const now = new Date().setHours(0, 0, 0, 0);
  const upcomingList = appointments
    .filter(a => (a.status === 'pending' || a.status === 'confirmed') && new Date(a.date) >= now)
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const nextAppt = upcomingList[0];

  const isToday = nextAppt ? new Date(nextAppt.date).toDateString() === new Date().toDateString() : false;

  return (
    <section className="user-section upcoming-appt-section">
      <div className="user-section-header-compact">
        <div>
          <div className="header-badge">CONSULTATION SCHEDULE</div>
          <h2 className="section-title">Upcoming Appointment</h2>
        </div>
        {upcomingList.length > 1 && (
          <button className="section-view-all-link" onClick={onNavigateAppointments}>
            View All ({upcomingList.length}) →
          </button>
        )}
      </div>

      {nextAppt ? (
        <TiltCard
          className={`upcoming-featured-card ${nextAppt.status === 'confirmed' ? 'confirmed-border' : ''}`}
          glowColor={nextAppt.status === 'confirmed' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(2, 132, 199, 0.12)'}
          maxTilt={3.5}
        >
          {isToday && (
            <div className="today-appt-alert-ribbon">
              <span className="pulse-dot-live" />
              <strong>Today's Appointment</strong>
              <span>— Consultation scheduled for {nextAppt.timeSlot}</span>
            </div>
          )}

          <div className="upcoming-featured-grid">
            {/* Left Doctor Info */}
            <div className="upcoming-doc-profile">
              <div className="upcoming-doc-avatar-wrap">
                <img
                  src={
                    nextAppt.doctor?.profilePhoto ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(nextAppt.doctor?.name || 'Dr')}&background=4285F4&color=fff`
                  }
                  alt={nextAppt.doctor?.name || 'Doctor'}
                  className="upcoming-doc-avatar"
                />
                {nextAppt.status === 'confirmed' && (
                  <span className="doc-verified-badge" title="Confirmed by Doctor">
                    ✓
                  </span>
                )}
              </div>

              <div className="upcoming-doc-details">
                <div className="upcoming-doc-name-row">
                  <h3>Dr. {nextAppt.doctor?.name}</h3>
                  <span className="specialty-pill">{nextAppt.doctor?.specialization || 'General Physician'}</span>
                </div>

                {nextAppt.doctor?.hospitalName && (
                  <p className="upcoming-location-line">
                    <MapPin size={14} color="#4285F4" />
                    <span>{nextAppt.doctor.hospitalName}</span>
                  </p>
                )}

                {nextAppt.reason && (
                  <p className="upcoming-reason-line">
                    <strong>Reason:</strong> {nextAppt.reason}
                  </p>
                )}
              </div>
            </div>

            {/* Middle Timing Details */}
            <div className="upcoming-timing-block">
              <div className="time-chip">
                <Calendar size={16} color="#4285F4" />
                <div>
                  <small>Date</small>
                  <strong>
                    {new Date(nextAppt.date).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </strong>
                </div>
              </div>

              <div className="time-chip">
                <Clock size={16} color="#34A853" />
                <div>
                  <small>Time Slot</small>
                  <strong>{nextAppt.timeSlot}</strong>
                </div>
              </div>

              <div className="status-chip-row">
                <span className={`status-badge-lg status-${nextAppt.status}`}>
                  {nextAppt.status === 'confirmed' ? (
                    <>
                      <CheckCircle size={15} /> Confirmed & Approved
                    </>
                  ) : (
                    <>
                      <AlertCircle size={15} /> Pending Doctor Approval
                    </>
                  )}
                </span>
                {nextAppt.doctor?.consultationFee && (
                  <span className="fee-badge">₹{nextAppt.doctor.consultationFee} Fee</span>
                )}
              </div>
            </div>

            {/* Right Action Block */}
            <div className="upcoming-actions-block">
              {nextAppt.status === 'confirmed' ? (
                <button
                  className="user-btn-slip"
                  onClick={() => onViewSlip(nextAppt)}
                >
                  <FileText size={16} />
                  <span>Get Approved Slip</span>
                </button>
              ) : (
                <div className="pending-slip-notice">
                  <Clock size={14} />
                  <span>Doctor is reviewing your requested slot</span>
                </div>
              )}

              <button
                className="user-btn-view-details"
                onClick={onNavigateAppointments}
              >
                <span>Manage Appointment</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </TiltCard>
      ) : (
        <div className="upcoming-empty-card">
          <div className="empty-icon-circle">
            <Calendar size={28} color="#4285F4" />
          </div>
          <h3>No Upcoming Consultations</h3>
          <p>You don't have any pending or confirmed appointments right now. Need medical advice?</p>
          <button className="user-btn-primary" onClick={onNavigateDoctors}>
            <Stethoscope size={16} />
            <span>Find a Doctor & Book</span>
          </button>
        </div>
      )}
    </section>
  );
};

export default UpcomingAppointment;
