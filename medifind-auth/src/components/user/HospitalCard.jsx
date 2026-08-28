import React from 'react';
import { motion } from 'framer-motion';
import { Building2, MapPin, BedDouble, Stethoscope, Phone, Navigation, ShieldCheck, Activity, Eye } from 'lucide-react';
import TiltCard from './TiltCard';

const HospitalCard = ({
  hospital,
  onViewDetails
}) => {
  if (!hospital) return null;

  const totalBeds = hospital.numberOfBeds || hospital.totalBeds || 100;
  const availableBeds = hospital.availableBeds !== undefined ? hospital.availableBeds : Math.round(totalBeds * 0.7);
  const occupancyPercent = Math.min(100, Math.max(0, Math.round(((totalBeds - availableBeds) / totalBeds) * 100)));
  const availRatio = availableBeds / (totalBeds || 1);

  // Bed Availability Color Logic
  let bedStatusColor = '#10b981'; // Green (High)
  let bedStatusText = 'High Availability';
  if (availRatio < 0.1) {
    bedStatusColor = '#ef4444'; // Red (Critical)
    bedStatusText = 'Critical Shortage';
  } else if (availRatio < 0.25) {
    bedStatusColor = '#f97316'; // Orange (Low)
    bedStatusText = 'Low Availability';
  } else if (availRatio < 0.5) {
    bedStatusColor = '#f59e0b'; // Yellow (Medium)
    bedStatusText = 'Moderate Capacity';
  }

  const isEmergency = hospital.emergencyService || hospital.emergencyAvailable;
  const servicesList = hospital.services || hospital.specialties || ['General Medicine', 'Emergency Care', 'Diagnostic Lab'];

  return (
    <TiltCard
      className="user-hospital-card-3d"
      glowColor="rgba(13, 148, 136, 0.15)"
      maxTilt={4}
      scale={1.02}
    >
      <div className="hosp-card-inner">
        {/* Card Header & Banner */}
        <div className="hosp-banner-wrap">
          {hospital.coverImage || hospital.images?.[0] ? (
            <img
              src={hospital.coverImage || hospital.images[0]}
              alt={hospital.hospitalName || hospital.name}
              className="hosp-banner-img"
              loading="lazy"
            />
          ) : (
            <div className="hosp-banner-placeholder">
              <Building2 size={32} color="#0d9488" />
            </div>
          )}

          {isEmergency && (
            <span className="hosp-emergency-badge">
              <Activity size={13} /> 24/7 Emergency
            </span>
          )}

          <div className="hosp-type-chip">
            {hospital.hospitalType || 'General Hospital'}
          </div>
        </div>

        {/* Hospital Info */}
        <div className="hosp-card-body">
          <div className="hosp-title-row">
            <h3 className="hosp-name">{hospital.hospitalName || hospital.name}</h3>
            <span className="hosp-verified-tag" title="Govt/NABH Accredited Facility">
              <ShieldCheck size={13} />
            </span>
          </div>

          <p className="hosp-location-line">
            <MapPin size={14} color="#0284c7" />
            <span>
              {hospital.address?.city || hospital.city || 'India'}
              {hospital.address?.state ? `, ${hospital.address.state}` : ''}
            </span>
          </p>

          {/* Live Bed Indicator */}
          <div className="hosp-bed-progress-box">
            <div className="hosp-bed-label-row">
              <span className="bed-icon-text">
                <BedDouble size={14} color={bedStatusColor} />
                <strong>{availableBeds} / {totalBeds}</strong> Beds Available
              </span>
              <span className="bed-status-indicator" style={{ color: bedStatusColor }}>
                ● {bedStatusText}
              </span>
            </div>

            <div className="hosp-progress-track">
              <div
                className="hosp-progress-fill"
                style={{
                  width: `${Math.round((availableBeds / (totalBeds || 1)) * 100)}%`,
                  background: bedStatusColor,
                }}
              />
            </div>
          </div>

          {/* Secondary Stats */}
          <div className="hosp-stats-row">
            <div className="hosp-stat-pill">
              <Stethoscope size={13} color="#0284c7" />
              <span>{hospital.numberOfDoctors || 12}+ Specialists</span>
            </div>
          </div>

          {/* Services Tag Chips */}
          <div className="hosp-services-wrap">
            {servicesList.slice(0, 3).map((serv, i) => (
              <span key={i} className="hosp-service-chip">
                {serv}
              </span>
            ))}
            {servicesList.length > 3 && (
              <span className="hosp-service-more">+{servicesList.length - 3} more</span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="hosp-card-actions">
          <button
            type="button"
            className="hosp-btn-view"
            onClick={() => onViewDetails(hospital)}
          >
            <Eye size={14} />
            <span>View Hospital</span>
          </button>

          {hospital.phone && (
            <a
              href={`tel:${hospital.phone}`}
              className="hosp-btn-call"
              title="Call hospital helpline"
            >
              <Phone size={14} />
              <span>Call</span>
            </a>
          )}
        </div>
      </div>
    </TiltCard>
  );
};

export default HospitalCard;
