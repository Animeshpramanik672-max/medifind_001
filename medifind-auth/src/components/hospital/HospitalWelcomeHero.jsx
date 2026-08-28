import React from 'react';
import { Building2, Activity, BedDouble, Stethoscope, ShieldCheck, MapPin, Edit3, ArrowRight } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';

const HospitalWelcomeHero = ({
  hospitalData,
  analyticsData,
  onUpdateBeds,
  onManageStaff,
  onViewLocation,
  onEditProfile,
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

  const totalBeds = hospitalData?.numberOfBeds || 0;
  const availBeds = hospitalData?.availableBeds ?? totalBeds;
  const occupiedBeds = Math.max(0, totalBeds - availBeds);
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const isEmergency = hospitalData?.emergencyService || hospitalData?.emergencyAvailable;

  return (
    <div className="hosp-welcome-hero">
      <div className="hosp-welcome-glow" />
      <div className="hosp-welcome-content">
        <div className="hosp-welcome-left">
          <div className="hosp-welcome-badge">
            <ShieldCheck size={14} /> Certified MediFind Hospital Operations Center
          </div>

          <h1 className="hosp-welcome-title">
            {getGreeting()}, {hospitalData?.hospitalName || 'Hospital Partner'} 👋
          </h1>

          <p className="hosp-welcome-subtitle">
            Operations & Capacity Control for <span className="hosp-date-pill">{todayFormatted}</span>.
          </p>

          <div className="hosp-hero-pills">
            <div className="hosp-hero-pill">
              <span className={`hero-pill-dot ${isEmergency ? 'dot-emerald' : 'dot-amber'}`} />
              <strong>24/7 Emergency:</strong> {isEmergency ? 'ACTIVE' : 'STANDBY'}
            </div>

            <div className="hosp-hero-pill">
              <span className="hero-pill-dot dot-blue" />
              <strong>Available Beds:</strong> {availBeds} / {totalBeds} ({100 - occupancyRate}%)
            </div>

            <div className="hosp-hero-pill">
              <span className="hero-pill-dot dot-purple" />
              <strong>Medical Staff:</strong> {hospitalData?.numberOfDoctors || 14} Doctors on Duty
            </div>
          </div>

          <div className="hosp-hero-actions">
            <button className="hosp-hero-btn primary" onClick={onUpdateBeds}>
              <BedDouble size={16} /> Update Live Beds
            </button>
            <button className="hosp-hero-btn secondary" onClick={onManageStaff}>
              <Stethoscope size={16} /> Medical Staff
            </button>
            <button className="hosp-hero-btn secondary" onClick={onViewLocation}>
              <MapPin size={16} /> Geolocation
            </button>
            <button className="hosp-hero-btn outline" onClick={onEditProfile}>
              <Edit3 size={15} /> Edit Details
            </button>
          </div>
        </div>

        <div className="hosp-welcome-right">
          <div className="hosp-hero-hospital-card">
            <img
              src={hospitalData?.image || hospitalData?.logo || `https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=400&q=80`}
              alt={hospitalData?.hospitalName || 'Hospital'}
              className="hosp-hero-img"
            />
            <div className="hosp-hero-card-meta">
              <h4>{hospitalData?.hospitalName || 'Hospital Name'}</h4>
              <p>{hospitalData?.hospitalType || 'Multi-Specialty Facility'}</p>
              <small>NABH / Reg: {hospitalData?.registrationNumber || 'Verified'}</small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalWelcomeHero;
