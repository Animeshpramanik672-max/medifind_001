import React from 'react';
import { Building2, Phone, Navigation, Mail, HelpCircle } from 'lucide-react';

const ContactHospitalCard = ({ appointment, onDirections }) => {
  if (!appointment) return null;

  const doctor = appointment.doctor || {};
  const hospitalName = doctor.hospitalName || 'MediFind Partner Hospital & Clinic';
  const clinicAddress = doctor.clinicAddress || 'Healthcare District, Balurghat, West Bengal';
  const phone = doctor.phone || '+91 33 2455 0000';
  const email = doctor.email || 'support@medifind.com';

  return (
    <div className="help-contact-card">
      <div className="help-contact-left">
        <div className="help-contact-icon">
          <Building2 size={24} />
        </div>
        <div className="help-contact-info">
          <h4>{hospitalName}</h4>
          <p>📍 {clinicAddress}</p>
          <p style={{ marginTop: '2px' }}>
            📞 Clinic Desk: <strong style={{ color: 'var(--user-primary, #4285F4)' }}>{phone}</strong> • ✉️ {email}
          </p>
        </div>
      </div>

      <div className="help-contact-buttons">
        <a href={`tel:${phone}`} className="appt-btn-primary">
          <Phone size={15} />
          <span>Call Hospital</span>
        </a>
        <button
          className="appt-btn-secondary"
          onClick={() => onDirections(appointment)}
        >
          <Navigation size={15} />
          <span>Get Directions</span>
        </button>
      </div>
    </div>
  );
};

export default ContactHospitalCard;
