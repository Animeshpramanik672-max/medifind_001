import React from 'react';
import { Clock, Download, Printer } from 'lucide-react';

const TodayScheduleTimeline = ({
  appointments = [],
  onApprove,
  onViewPatient,
  onDownloadCsv,
  onPrintPdf,
}) => {
  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header" style={{ flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3>Today's Schedule & Timeline</h3>
          <p>Chronological patient consultations scheduled for today.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {appointments.length > 0 && (
            <span className="doctor-panel-badge blue">
              {appointments.length} Consultations
            </span>
          )}
          {onDownloadCsv && (
            <button
              type="button"
              onClick={onDownloadCsv}
              className="doctor-view-all-link"
              title="Download today's patient list (CSV)"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <Download size={13} /> Daily CSV
            </button>
          )}
          {onPrintPdf && (
            <button
              type="button"
              onClick={onPrintPdf}
              className="doctor-view-all-link"
              title="Print or save today's patient sheet as PDF"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
            >
              <Printer size={13} /> Print / PDF
            </button>
          )}
        </div>
      </div>

      <div className="doctor-timeline-body">
        {appointments.length === 0 ? (
          <div className="doctor-empty-state">
            <div className="empty-icon">☕</div>
            <h4>No Consultations Scheduled Today</h4>
            <p>You have no appointments booked for today. Enjoy your day or publish new open time slots in the Schedule tab.</p>
          </div>
        ) : (
          <div className="doctor-timeline-list">
            {appointments.map((appt, idx) => (
              <div key={appt._id || idx} className="doctor-timeline-item">
                <div className="timeline-marker">
                  <div className={`timeline-dot status-${appt.status}`} />
                  {idx < appointments.length - 1 && <div className="timeline-line" />}
                </div>

                <div className="timeline-content">
                  <div className="timeline-time">
                    <Clock size={13} /> {appt.timeSlot}
                  </div>

                  <div className="timeline-patient-card">
                    <div className="timeline-patient-info">
                      <img
                        src={appt.user?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(appt.user?.name || 'Patient')}&background=0284c7&color=fff`}
                        alt={appt.user?.name || 'Patient'}
                        className="timeline-avatar"
                        onClick={() => appt.user && onViewPatient(appt.user)}
                      />
                      <div>
                        <strong
                          className="patient-name-link"
                          onClick={() => appt.user && onViewPatient(appt.user)}
                        >
                          {appt.user?.name || 'Patient'}
                        </strong>
                        <div className="patient-meta-sub">
                          {appt.user?.bloodGroup && (
                            <span className="blood-tag-sm">🩸 {appt.user.bloodGroup}</span>
                          )}
                          <span className="reason-tag">
                            {appt.reason || 'General Consultation'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="timeline-actions">
                      <span className={`status-pill pill-${appt.status}`}>
                        {appt.status === 'confirmed' ? '✓ Confirmed' : appt.status === 'pending' ? '⏳ Pending' : 'Cancelled'}
                      </span>

                      {appt.status === 'pending' && (
                        <button
                          className="timeline-quick-approve-btn"
                          onClick={() => onApprove(appt._id, appt.user?.name)}
                        >
                          Approve
                        </button>
                      )}

                      {appt.user && (
                        <button
                          className="timeline-details-btn"
                          onClick={() => onViewPatient(appt.user)}
                          title="View Medical Profile"
                        >
                          👁️
                        </button>
                      )}
                    </div>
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

export default TodayScheduleTimeline;
