import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Stethoscope, Building2, Star, BedDouble, Activity, ArrowRight, Navigation } from 'lucide-react';
import TiltCard from './TiltCard';

const NearbyHealthcare = ({
  location = '',
  doctors = [],
  hospitals = [],
  onExploreDoctors,
  onExploreHospitals,
  onDetectLocation,
  isDetectingLocation = false
}) => {
  // Aggregate stats
  const totalDoctors = doctors.length;
  const avgDoctorRating = totalDoctors > 0
    ? (doctors.reduce((sum, d) => sum + Number(d.averageRating || d.rating || 4.5), 0) / totalDoctors).toFixed(1)
    : '4.8';

  const totalHospitals = hospitals.length;
  const emergencyHospitals = hospitals.filter(h => h.emergencyService || h.emergencyAvailable).length;
  const totalBeds = hospitals.reduce((sum, h) => sum + (h.availableBeds || h.numberOfBeds || 0), 0);

  // Top Doctor Specializations
  const topSpecialties = [...new Set(doctors.map(d => d.specialization).filter(Boolean))].slice(0, 3);

  const displayLocation = location
    ? (location.includes('Lat:') ? 'Your Current Area' : location)
    : 'Your Location';

  return (
    <section className="user-section nearby-healthcare-section">
      <div className="user-section-header-compact">
        <div>
          <div className="header-badge">GEOLOCATION DISCOVERY</div>
          <h2 className="section-title">Healthcare Near {displayLocation}</h2>
        </div>
        <button
          className="user-btn-locate-toggle"
          onClick={onDetectLocation}
          disabled={isDetectingLocation}
        >
          <Navigation size={14} className={isDetectingLocation ? 'spin-icon' : ''} />
          <span>{isDetectingLocation ? 'Detecting...' : 'Change Location'}</span>
        </button>
      </div>

      <div className="nearby-interactive-grid">
        {/* Nearby Doctors 3D Card */}
        <TiltCard
          className="nearby-3d-card card-doctors"
          glowColor="rgba(2, 132, 199, 0.16)"
          maxTilt={5}
          scale={1.02}
          onClick={onExploreDoctors}
        >
          <div className="nearby-card-background-icon">
            <Stethoscope size={120} />
          </div>

          <div className="nearby-card-inner">
            <div className="nearby-badge-pill pill-doctors">
              <Stethoscope size={15} />
              <span>Specialist Care</span>
            </div>

            <div className="nearby-hero-stat">
              <span className="stat-big-num">{totalDoctors > 0 ? totalDoctors : '15+'}</span>
              <span className="stat-big-label">Doctors Ready to Consult</span>
            </div>

            <div className="nearby-meta-list">
              <div className="nearby-meta-item">
                <Star size={16} color="#FBBC05" fill="#FBBC05" />
                <span><strong>{avgDoctorRating}★</strong> Average Specialist Rating</span>
              </div>
              <div className="nearby-meta-item">
                <MapPin size={16} color="#4285F4" />
                <span>
                  {topSpecialties.length > 0
                    ? `Top: ${topSpecialties.join(', ')}`
                    : 'Cardiology, Pediatrics, Dentistry'}
                </span>
              </div>
            </div>

            <div className="nearby-card-action">
              <button className="user-btn-explore-card" onClick={onExploreDoctors}>
                <span>Explore Nearby Doctors</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </TiltCard>

        {/* Nearby Hospitals 3D Card */}
        <TiltCard
          className="nearby-3d-card card-hospitals"
          glowColor="rgba(13, 148, 136, 0.16)"
          maxTilt={5}
          scale={1.02}
          onClick={onExploreHospitals}
        >
          <div className="nearby-card-background-icon">
            <Building2 size={120} />
          </div>

          <div className="nearby-card-inner">
            <div className="nearby-badge-pill pill-hospitals">
              <Building2 size={15} />
              <span>Accredited Centers</span>
            </div>

            <div className="nearby-hero-stat">
              <span className="stat-big-num">{totalHospitals > 0 ? totalHospitals : '8+'}</span>
              <span className="stat-big-label">Network Hospitals & Clinics</span>
            </div>

            <div className="nearby-meta-list">
              <div className="nearby-meta-item">
                <BedDouble size={16} color="#34A853" />
                <span><strong>{totalBeds > 0 ? `${totalBeds} Beds` : 'Live Beds'}</strong> Monitored in Real-time</span>
              </div>
              <div className="nearby-meta-item">
                <Activity size={16} color="#EA4335" />
                <span><strong>{emergencyHospitals > 0 ? `${emergencyHospitals} Centers` : '24/7 Units'}</strong> Emergency Ready</span>
              </div>
            </div>

            <div className="nearby-card-action">
              <button className="user-btn-explore-card hosp-explore-btn" onClick={onExploreHospitals}>
                <span>Explore Nearby Hospitals</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </TiltCard>
      </div>
    </section>
  );
};

export default NearbyHealthcare;
