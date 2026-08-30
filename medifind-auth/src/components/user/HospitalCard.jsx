import React from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  MapPin,
  BedDouble,
  Stethoscope,
  Phone,
  ShieldCheck,
  Activity,
  Eye,
  Star,
  ArrowRight,
  Navigation,
} from 'lucide-react';
import TiltCard from './TiltCard';

const HospitalCard = ({
  hospital,
  onViewDetails,
}) => {
  if (!hospital) return null;

  const displayName = hospital.hospitalName || hospital.name || 'Healthcare Facility';
  const displayCity = hospital.address?.city || hospital.city || 'Location not listed';
  const displayState = hospital.address?.state ? `, ${hospital.address.state}` : '';
  const fullLocation = `${displayCity}${displayState}`;

  const totalBeds = hospital.numberOfBeds || hospital.totalBeds || 100;
  const availableBeds = hospital.availableBeds !== undefined ? hospital.availableBeds : Math.round(totalBeds * 0.7);
  const availRatio = availableBeds / (totalBeds || 1);

  // Bed Availability Color & Status Logic
  let bedStatusColor = '#10b981'; // Green (High)
  let bedStatusText = 'Available';
  let bedStatusBg = 'rgba(16, 185, 129, 0.12)';

  if (availRatio <= 0.15) {
    bedStatusColor = '#ef4444'; // Red (Critical)
    bedStatusText = 'Critical Beds';
    bedStatusBg = 'rgba(239, 68, 68, 0.12)';
  } else if (availRatio <= 0.35) {
    bedStatusColor = '#f59e0b'; // Amber (Moderate)
    bedStatusText = 'Limited Beds';
    bedStatusBg = 'rgba(245, 158, 11, 0.12)';
  }

  const isEmergency = hospital.emergencyService || hospital.emergencyAvailable;
  const rating = Number(hospital.rating || 4.8).toFixed(1);
  const rawServices = hospital.services && hospital.services.length > 0
    ? hospital.services
    : hospital.specialties && hospital.specialties.length > 0
    ? hospital.specialties
    : ['General Medicine', 'Emergency Care', 'Trauma Unit'];

  const servicesList = rawServices
    .map((s) => {
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object' && s.name && s.available !== false) return s.name;
      return null;
    })
    .filter(Boolean);

  return (
    <TiltCard
      className="user-hospital-card-3d"
      glowColor="rgba(2, 132, 199, 0.12)"
      maxTilt={3.5}
      scale={1.015}
    >
      <div className="hosp-card-inner">
        {/* Card Header Banner */}
        <div className="hosp-banner-wrap">
          {hospital.coverImage || hospital.image || hospital.images?.[0] ? (
            <img
              src={hospital.coverImage || hospital.image || hospital.images[0]}
              alt={displayName}
              className="hosp-banner-img"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextSibling.style.display = 'flex';
              }}
            />
          ) : null}

          <div
            className="hosp-banner-placeholder"
            style={{ display: (hospital.coverImage || hospital.image || hospital.images?.[0]) ? 'none' : 'flex' }}
          >
            <Building2 size={36} color="#0284c7" />
          </div>

          <div className="hosp-banner-gradient-overlay" />

          {/* Badges on Banner */}
          <div className="hosp-banner-top-badges">
            {isEmergency ? (
              <span className="hosp-emergency-badge">
                <span className="emergency-live-dot" />
                <Activity size={12} /> 24/7 Emergency
              </span>
            ) : (
              <span className="hosp-standard-badge">Standard Care</span>
            )}

            <span className="hosp-rating-badge">
              <Star size={12} fill="#FBBF24" stroke="#FBBF24" />
              <span>{rating}</span>
            </span>
          </div>

          <div className="hosp-type-chip">
            {hospital.hospitalType || 'Multi-Speciality'}
          </div>
        </div>

        {/* Card Body */}
        <div className="hosp-card-body">
          {/* Title & Verified Badge */}
          <div className="hosp-title-row">
            <h3 className="hosp-name" title={displayName}>
              {displayName}
            </h3>
            <span className="hosp-verified-tag" title="Verified Hospital Partner">
              <ShieldCheck size={16} color="#0284c7" />
            </span>
          </div>

          {/* Location */}
          <p className="hosp-location-line" title={fullLocation}>
            <MapPin size={14} className="hosp-loc-pin" />
            <span>{fullLocation}</span>
          </p>

          {/* Live Bed Indicator */}
          <div className="hosp-bed-progress-box">
            <div className="hosp-bed-label-row">
              <span className="bed-icon-text">
                <BedDouble size={14} color={bedStatusColor} />
                <span>
                  <strong>{availableBeds}</strong> / {totalBeds} Beds Ready
                </span>
              </span>
              <span
                className="bed-status-indicator"
                style={{ color: bedStatusColor, background: bedStatusBg }}
              >
                ● {bedStatusText}
              </span>
            </div>

            <div className="hosp-progress-track">
              <div
                className="hosp-progress-fill"
                style={{
                  width: `${Math.min(100, Math.round((availableBeds / (totalBeds || 1)) * 100))}%`,
                  background: bedStatusColor,
                }}
              />
            </div>
          </div>

          {/* Specialists & Doctors row */}
          <div className="hosp-stats-row">
            <div className="hosp-stat-pill">
              <Stethoscope size={13} color="#059669" />
              <span>{hospital.numberOfDoctors || 15}+ Specialists</span>
            </div>
          </div>

          {/* Services / Specialties */}
          <div className="hosp-services-wrap">
            {servicesList.slice(0, 3).map((serv, i) => (
              <span key={i} className="hosp-service-chip">
                {typeof serv === 'string' ? serv : serv?.name || String(serv)}
              </span>
            ))}
            {servicesList.length > 3 && (
              <span className="hosp-service-more">+{servicesList.length - 3} more</span>
            )}
          </div>

          {/* Actions Footer */}
          <div className="hosp-card-actions">
            <button
              type="button"
              className="hosp-btn-view"
              onClick={() => onViewDetails(hospital)}
            >
              <Eye size={14} />
              <span>View Details</span>
            </button>

            {hospital.phone && (
              <a
                href={`tel:${hospital.phone}`}
                className="hosp-btn-call"
                title={`Call ${displayName}: ${hospital.phone}`}
                aria-label={`Call ${displayName}`}
              >
                <Phone size={14} />
                <span>Call</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </TiltCard>
  );
};

export default HospitalCard;
