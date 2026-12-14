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
  const displayAddress =
    hospital.address?.fullAddress ||
    (typeof hospital.address === 'string' ? hospital.address : '') ||
    '';
  const displayCity = hospital.address?.city || hospital.city || 'Location not listed';
  const displayState = hospital.address?.state ? `, ${hospital.address.state}` : '';
  const fullLocation = displayAddress || `${displayCity}${displayState}`;

  const isRegisteredVerified = Boolean(
    hospital.isVerifiedPartner === true ||
      (hospital.isDirectoryListing !== true &&
        hospital.isRegistered !== false &&
        (hospital.isApproved === true ||
          hospital.isVerified === true ||
          hospital.verificationStatus === 'approved' ||
          hospital.status === 'approved'))
  );
  const isDirectoryOnly = !isRegisteredVerified;

  const totalBeds = hospital.numberOfBeds || hospital.totalBeds || 0;
  const availableBeds = hospital.availableBeds !== undefined ? hospital.availableBeds : 0;
  const availRatio = totalBeds > 0 ? availableBeds / totalBeds : 1;

  // Bed Availability Color & Status Logic (Registered hospitals only)
  let bedStatusColor = '#34A853'; // Green (High)
  let bedStatusText = 'Available';
  let bedStatusBg = 'rgba(16, 185, 129, 0.12)';

  if (availRatio <= 0.15) {
    bedStatusColor = '#EA4335'; // Red (Critical)
    bedStatusText = 'Critical Beds';
    bedStatusBg = 'rgba(239, 68, 68, 0.12)';
  } else if (availRatio <= 0.35) {
    bedStatusColor = '#FBBC05'; // Amber (Moderate)
    bedStatusText = 'Limited Beds';
    bedStatusBg = 'rgba(245, 158, 11, 0.12)';
  }

  const isEmergency = hospital.emergencyService || hospital.emergencyAvailable;
  const rating = hospital.rating ? Number(hospital.rating).toFixed(1) : null;
  const rawServices =
    hospital.services && hospital.services.length > 0
      ? hospital.services
      : hospital.specialties && hospital.specialties.length > 0
      ? hospital.specialties
      : [];

  const servicesList = rawServices
    .map((s) => {
      if (typeof s === 'string') return s;
      if (s && typeof s === 'object' && s.name && s.available !== false) return s.name;
      return null;
    })
    .filter(Boolean);

  const coords = hospital.location?.coordinates || hospital.coordinates || [];
  const directionsUrl =
    Array.isArray(coords) && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${displayName}, ${fullLocation}`)}`;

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
            <Building2 size={36} color="#4285F4" />
          </div>

          <div className="hosp-banner-gradient-overlay" />

          {/* Badges on Banner */}
          <div className="hosp-banner-top-badges">
            {isEmergency ? (
              <span className="hosp-emergency-badge">
                <span className="emergency-live-dot" />
                <Activity size={12} /> 24/7 Emergency
              </span>
            ) : isDirectoryOnly ? (
              <span className="hosp-standard-badge">Unregistered Listing</span>
            ) : (
              <span className="hosp-standard-badge">Standard Care</span>
            )}

            {hospital.distanceKm != null ? (
              <span className="hosp-rating-badge">
                <Navigation size={11} />
                <span>{hospital.distanceKm} km</span>
              </span>
            ) : rating ? (
              <span className="hosp-rating-badge">
                <Star size={12} fill="#FBBC05" stroke="#FBBC05" />
                <span>{rating}</span>
              </span>
            ) : null}
          </div>

          <div className="hosp-type-chip">
            {isDirectoryOnly ? 'Public Directory' : (hospital.hospitalType || 'Multi-Speciality')}
          </div>
        </div>

        {/* Card Body */}
        <div className="hosp-card-body">
          {/* Title & Registration Status */}
          <div className="hosp-title-row">
            <h3 className="hosp-name" title={displayName}>
              {displayName}
            </h3>
            {isRegisteredVerified ? (
              <span className="hosp-verified-tag" title="Verified Hospital Partner">
                <ShieldCheck size={16} color="#4285F4" />
              </span>
            ) : (
              <span
                title="Not registered on MediFind — public directory listing"
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#b45309',
                  background: '#fef3c7',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  whiteSpace: 'nowrap',
                }}
              >
                Not Registered
              </span>
            )}
          </div>

          {/* Full Location */}
          <p className="hosp-location-line" title={fullLocation} style={{ whiteSpace: 'normal', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
            <MapPin size={14} className="hosp-loc-pin" style={{ marginTop: '2px', flexShrink: 0 }} />
            <span>{fullLocation}</span>
          </p>

          {/* Phone Number (Always visible on card) */}
          <p
            className="hosp-location-line"
            style={{
              marginTop: '4px',
              color: hospital.phone ? '#0f172a' : '#64748b',
              fontWeight: hospital.phone ? 600 : 500,
            }}
          >
            <Phone size={14} color={hospital.phone ? '#34A853' : '#94a3b8'} style={{ flexShrink: 0 }} />
            <span>{hospital.phone || 'Phone number not listed in directory'}</span>
          </p>

          {/* Live Bed Indicator (Registered hospitals with real bed data only) */}
          {!isDirectoryOnly && totalBeds > 0 && (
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
          )}

          {/* Specialists & Doctors row (Registered only) */}
          {!isDirectoryOnly && hospital.numberOfDoctors > 0 && (
            <div className="hosp-stats-row">
              <div className="hosp-stat-pill">
                <Stethoscope size={13} color="#34A853" />
                <span>{hospital.numberOfDoctors}+ Specialists</span>
              </div>
            </div>
          )}

          {/* Services / Specialties */}
          {servicesList.length > 0 && (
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
          )}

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

            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hosp-btn-view"
              style={{ textDecoration: 'none', textAlign: 'center', justifyContent: 'center' }}
              title="Open Google Maps Directions"
            >
              <Navigation size={14} />
              <span>Directions</span>
            </a>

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
