import React from 'react';
import { Calendar, Stethoscope, Sparkles } from 'lucide-react';

const EmptyAppointments = ({ onFindDoctors }) => {
  return (
    <div className="appt-empty-state">
      <div className="appt-empty-icon-box">
        <Calendar size={36} />
      </div>
      <h3>No Appointments Yet</h3>
      <p>
        You do not have any pending or upcoming consultations scheduled. Find the right specialist doctor across our hospital network and book your appointment in seconds.
      </p>
      <button className="appt-btn-primary" onClick={onFindDoctors}>
        <Stethoscope size={16} />
        <span>Find & Book a Doctor</span>
      </button>
    </div>
  );
};

export default EmptyAppointments;
