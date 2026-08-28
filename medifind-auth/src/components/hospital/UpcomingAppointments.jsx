import React from 'react';
import { Calendar, Clock, UserCheck, ArrowRight } from 'lucide-react';

const UpcomingAppointments = ({ onViewDoctors }) => {
  const dummyAppointments = [
    { patient: 'Rohan Sharma', time: '10:30 AM', dept: 'Cardiology', doctor: 'Dr. Vivek Sengupta', status: 'Confirmed' },
    { patient: 'Ananya Roy', time: '11:15 AM', dept: 'Pediatrics', doctor: 'Dr. Priya Das', status: 'Confirmed' },
    { patient: 'Sourav Ganguly', time: '02:00 PM', dept: 'Orthopedics', doctor: 'Dr. Rajesh Mukherjee', status: 'Pending' },
    { patient: 'Debasree Majumdar', time: '03:45 PM', dept: 'Neurology', doctor: 'Dr. Animesh Pramanik', status: 'Confirmed' },
  ];

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Calendar size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Upcoming Outpatient Consultations</h3>
            <p style={{ margin: 0 }}>Specialist appointments and OPD bookings.</p>
          </div>
        </div>

        <button className="hosp-view-all-link" onClick={onViewDoctors}>
          Staff Directory →
        </button>
      </div>

      <div className="hosp-upcoming-list">
        {dummyAppointments.map((appt, idx) => (
          <div key={idx} className="hosp-upcoming-item">
            <div className="hosp-upcoming-left">
              <div className="hosp-upcoming-avatar">
                {appt.patient.charAt(0)}
              </div>
              <div>
                <strong className="hosp-patient-name">{appt.patient}</strong>
                <p className="hosp-doctor-dept">{appt.dept} • {appt.doctor}</p>
              </div>
            </div>

            <div className="hosp-upcoming-right">
              <span className="hosp-time-chip">🕒 {appt.time}</span>
              <span className={`status-pill ${appt.status === 'Confirmed' ? 'pill-confirmed' : 'pill-pending'}`}>
                {appt.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UpcomingAppointments;
