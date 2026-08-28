import React from 'react';
import { Calendar, Users, Clock, Plus, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';

const DoctorWelcomeHero = ({
  doctor,
  stats = {},
  onManageSchedule,
  onViewAppointments,
  onViewPatients,
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const todayCount = stats.todayCount || 0;
  const pendingCount = stats.pendingApprovals || 0;
  const patientCount = stats.totalPatients || 0;

  return (
    <div className="doctor-welcome-hero">
      <div className="doctor-welcome-hero-bg-glow" />
      <div className="doctor-welcome-hero-content">
        <div className="doctor-welcome-left">
          <div className="doctor-welcome-badge">
            <Sparkles size={13} /> MediFind Certified Doctor Portal
          </div>

          <h1 className="doctor-welcome-title">
            {getGreeting()}, Dr. {doctor?.name || 'Practitioner'} 👋
          </h1>

          <p className="doctor-welcome-subtitle">
            Here is your daily medical practice overview for <span className="doctor-date-pill">{todayFormatted}</span>.
          </p>

          <div className="doctor-hero-pills">
            <div className="doctor-hero-pill">
              <span className="hero-pill-dot dot-blue" />
              <strong>{todayCount}</strong> {todayCount === 1 ? 'appointment' : 'appointments'} today
            </div>
            <div className="doctor-hero-pill">
              <span className="hero-pill-dot dot-amber" />
              <strong>{pendingCount}</strong> pending {pendingCount === 1 ? 'request' : 'requests'}
            </div>
            <div className="doctor-hero-pill">
              <span className="hero-pill-dot dot-emerald" />
              <strong>{patientCount}</strong> active {patientCount === 1 ? 'patient' : 'patients'}
            </div>
          </div>

          <div className="doctor-hero-actions">
            <button
              className="doctor-hero-btn primary"
              onClick={onManageSchedule}
            >
              <Calendar size={16} /> Manage Schedule
            </button>
            <button
              className="doctor-hero-btn secondary"
              onClick={onViewAppointments}
            >
              <Clock size={16} /> View Appointments <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="doctor-welcome-right">
          <div className="doctor-avatar-card">
            <div className="doctor-avatar-glow" />
            <img
              src={doctor?.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor?.name || 'Doctor')}&background=0284c7&color=fff&size=180`}
              alt={doctor?.name || 'Doctor'}
              className="doctor-hero-avatar-img"
            />
            <div className="doctor-avatar-badge">
              <ShieldCheck size={14} /> Verified MD
            </div>
            <div className="doctor-avatar-caption">
              <h4>Dr. {doctor?.name || 'Doctor'}</h4>
              <p>{doctor?.specialization || 'Medical Specialist'}</p>
              {doctor?.hospitalName && <small>🏥 {doctor.hospitalName}</small>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorWelcomeHero;
