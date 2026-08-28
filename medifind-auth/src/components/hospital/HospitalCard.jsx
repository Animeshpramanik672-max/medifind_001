import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Star,
  Activity,
  BedDouble,
  Stethoscope,
  Phone,
  ArrowRight,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import './HospitalCard.css';

const HospitalCard = ({ hospital, onViewDetails }) => {
  if (!hospital) return null;

  const {
    _id,
    hospitalName,
    name,
    hospitalType,
    address,
    city,
    emergencyService,
    emergencyAvailable,
    is24Hours,
    numberOfBeds,
    availableBeds,
    numberOfDoctors,
    specialties = [],
    rating = 4.8,
    numReviews = 0,
    image,
    phone,
  } = hospital;

  const displayName = hospitalName || name || 'Hospital Facility';
  const displayCity = address?.city || city || 'Location not listed';
  const isEmergencyActive = emergencyService || emergencyAvailable;
  const topSpecialties = (specialties || []).slice(0, 3);

  return (
    <div className="hosp-card">
      {/* Top Banner / Image */}
      <div className="hosp-card-hero">
        {image ? (
          <img src={image} alt={displayName} className="hosp-card-img" />
        ) : (
          <div className="hosp-card-img-placeholder">
            <Building2 size={44} />
            <span style={{ fontSize: '0.75rem', fontWeight: 600, opacity: 0.85 }}>Verified Facility</span>
          </div>
        )}

        {/* Top Badges */}
        <div className="hosp-card-badges-top">
          {isEmergencyActive ? (
            <span className="hosp-badge-pill badge-emergency">
              <Activity size={12} /> 24/7 Emergency
            </span>
          ) : (
            <span className="hosp-badge-pill" style={{ background: 'rgba(15, 23, 42, 0.65)', color: '#F1F5F9' }}>
              <Clock size={12} /> Standard Care
            </span>
          )}

          <span className="hosp-badge-pill badge-rating">
            <Star size={12} fill="#FBBF24" stroke="#FBBF24" /> {Number(rating || 4.8).toFixed(1)}
          </span>
        </div>

        {/* Hospital Type Tag */}
        <span className="badge-type">{hospitalType || 'General Hospital'}</span>
      </div>

      {/* Body Content */}
      <div className="hosp-card-body">
        <h3 className="hosp-card-title" title={displayName}>
          {displayName}
        </h3>

        <div className="hosp-card-location">
          <MapPin size={14} color="#0284C7" />
          <span>{displayCity}{address?.state ? `, ${address.state}` : ''}</span>
        </div>

        {/* Meta Stats Row */}
        <div className="hosp-card-meta-row">
          <div className="hosp-card-meta-item">
            <BedDouble size={14} color="#0284C7" />
            <span>
              {availableBeds !== undefined && availableBeds > 0
                ? `${availableBeds} / ${numberOfBeds || availableBeds} Beds Avail`
                : `${numberOfBeds || 0} Beds`}
            </span>
          </div>

          <div className="hosp-card-meta-item">
            <Stethoscope size={14} color="#10B981" />
            <span>{numberOfDoctors || 0} Doctors</span>
          </div>
        </div>

        {/* Specialties / Services Pills */}
        <div className="hosp-card-tags">
          {topSpecialties.length > 0 ? (
            topSpecialties.map((spec, i) => (
              <span key={i} className="hosp-tag-pill">
                {spec}
              </span>
            ))
          ) : (
            <span className="hosp-tag-pill">General Medicine</span>
          )}
          {specialties.length > 3 && (
            <span className="hosp-tag-pill" style={{ background: '#F8FAFC', color: '#64748B' }}>
              +{specialties.length - 3} more
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="hosp-card-footer">
          {onViewDetails ? (
            <button
              type="button"
              className="hosp-btn-details"
              style={{ cursor: 'pointer', border: 'none' }}
              onClick={() => onViewDetails(hospital)}
            >
              <span>View Details</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <Link to={`/hospitals/${_id}`} className="hosp-btn-details">
              <span>View Details</span>
              <ArrowRight size={14} />
            </Link>
          )}

          {phone && (
            <a href={`tel:${phone}`} className="hosp-btn-call" title={`Call Helpline: ${phone}`}>
              <Phone size={15} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default HospitalCard;
