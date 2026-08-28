import React from 'react';
import { Calendar, Clock, ArrowRight, Check, X, Eye } from 'lucide-react';

const UpcomingAppointments = ({
  appointments = [],
  onApprove,
  onDecline,
  onViewPatient,
  onViewAll,
}) => {
  const upcoming = appointments
    .filter(a => new Date(a.date) >= new Date().setHours(0,0,0,0) && a.status !== 'cancelled')
    .slice(0, 5);

  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header">
        <div>
          <h3>Upcoming Appointments</h3>
          <p>Next upcoming patient bookings requiring attention or preparation.</p>
        </div>
        <button className="doctor-view-all-link" onClick={onViewAll}>
          View All ({appointments.length}) <ArrowRight size={13} />
        </button>
      </div>

      <div className="upcoming-appointments-body">
        {upcoming.length === 0 ? (
          <div className="doctor-empty-state">
            <div className="empty-icon">📅</div>
            <h4>No Upcoming Bookings</h4>
            <p>Your upcoming schedule is currently clear. New bookings will automatically appear here.</p>
          </div>
        ) : (
          <div className="upcoming-cards-list">
            {upcoming.map((appt) => (
              <div key={appt._id} className={`upcoming-appt-card status-${appt.status}`}>
                <div className="upcoming-left">
                  <img
                    src={appt.user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.user?.name || 'Patient')}&background=0284c7&color=fff`}
                    alt={appt.user?.name || 'Patient'}
                    className="upcoming-avatar"
                    onClick={() => appt.user && onViewPatient(appt.user)}
                  />
                  <div>
                    <h4
                      className="upcoming-patient-name"
                      onClick={() => appt.user && onViewPatient(appt.user)}
                    >
                      {appt.user?.name || 'Patient'}
                    </h4>
                    <p className="upcoming-reason">{appt.reason || 'General Consultation'}</p>
                    <div className="upcoming-timing">
                      <span>📅 {new Date(appt.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                      <span>🕒 {appt.timeSlot}</span>
                    </div>
                  </div>
                </div>

                <div className="upcoming-right">
                  <span className={`status-pill pill-${appt.status}`}>
                    {appt.status === 'confirmed' ? '✓ Approved' : '⏳ Pending'}
                  </span>

                  <div className="upcoming-action-btns">
                    {appt.status === 'pending' ? (
                      <>
                        <button
                          className="btn-approve-sm"
                          onClick={() => onApprove(appt._id, appt.user?.name)}
                          title="Approve & Issue Slip"
                        >
                          <Check size={14} /> Approve
                        </button>
                        <button
                          className="btn-decline-sm"
                          onClick={() => onDecline(appt._id, appt.user?.name)}
                          title="Decline Booking"
                        >
                          <X size={14} />
                        </button>
                      </>
                    ) : null}

                    {appt.user && (
                      <button
                        className="btn-view-sm"
                        onClick={() => onViewPatient(appt.user)}
                        title="View Patient Details"
                      >
                        <Eye size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UpcomingAppointments;
