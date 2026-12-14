import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, ArrowRight, Eye, Sparkles } from 'lucide-react';
import AppointmentCard from './AppointmentCard';
import AppointmentReminder from './AppointmentReminder';
import WhatToExpect from './WhatToExpect';
import ContactHospitalCard from './ContactHospitalCard';
import EmptyAppointments from './EmptyAppointments';
import AppointmentStatus from './AppointmentStatus';

const UpcomingAppointments = ({
  appointments = [],
  onViewDetails,
  onReschedule,
  onCancel,
  onDirections,
  onNavigateDoctors,
}) => {
  const now = new Date().setHours(0, 0, 0, 0);

  // Filter pending or confirmed upcoming appointments sorted by date & timeSlot
  const upcomingList = appointments
    .filter(
      (a) =>
        (a.status === 'pending' || a.status === 'confirmed' || a.status === 'scheduled') &&
        new Date(a.date) >= now
    )
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  if (upcomingList.length === 0) {
    return <EmptyAppointments onFindDoctors={onNavigateDoctors} />;
  }

  const primaryAppt = upcomingList[0];
  const otherUpcoming = upcomingList.slice(1);

  return (
    <div className="upcoming-appointments-section">
      {/* Smart Live Countdown Reminder */}
      <AppointmentReminder appointment={primaryAppt} />

      {/* Main Featured Appointment Card */}
      <AppointmentCard
        appointment={primaryAppt}
        onViewDetails={onViewDetails}
        onReschedule={onReschedule}
        onCancel={onCancel}
        onDirections={onDirections}
      />

      {/* Additional upcoming appointments if user booked multiple specialists */}
      {otherUpcoming.length > 0 && (
        <div style={{ margin: '2rem 0' }}>
          <h4
            style={{
              fontSize: '1.05rem',
              fontWeight: 800,
              color: 'var(--user-text-primary, #0f172a)',
              marginBottom: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>Other Upcoming Consultations</span>
            <span
              style={{
                fontSize: '0.75rem',
                background: 'var(--user-primary, #4285F4)',
                color: '#fff',
                padding: '1px 7px',
                borderRadius: '10px',
              }}
            >
              {otherUpcoming.length}
            </span>
          </h4>

          <div className="appt-multi-list">
            {otherUpcoming.map((appt) => {
              const doc = appt.doctor || {};
              return (
                <div key={appt._id} className="appt-compact-row-card">
                  <img
                    src={
                      doc.profilePhoto ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(
                        doc.name || 'Dr'
                      )}&background=0284c7&color=fff`
                    }
                    alt={doc.name}
                    className="appt-compact-doc-avatar"
                  />

                  <div>
                    <h4 style={{ margin: '0 0 2px', fontSize: '0.98rem', color: '#0f172a' }}>
                      Dr. {doc.name}
                    </h4>
                    <span style={{ fontSize: '0.78rem', color: '#4285F4', fontWeight: 600 }}>
                      {doc.specialization || 'Specialist'}
                    </span>
                    {doc.hospitalName && (
                      <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                        🏥 {doc.hospitalName}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a' }}>
                      📅 {new Date(appt.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>🕒 {appt.timeSlot}</span>
                    <AppointmentStatus status={appt.status} />
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      className="appt-btn-primary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      onClick={() => onViewDetails(appt)}
                    >
                      <Eye size={13} />
                      <span>View</span>
                    </button>
                    <button
                      className="appt-btn-secondary"
                      style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                      onClick={() => onReschedule(appt)}
                    >
                      Reschedule
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* What to Expect Checklist */}
      <WhatToExpect />

      {/* Contact Hospital Card */}
      <ContactHospitalCard
        appointment={primaryAppt}
        onDirections={onDirections}
      />
    </div>
  );
};

export default UpcomingAppointments;
