import React from 'react';
import { motion } from 'framer-motion';
import { Heart, Star, MapPin, Stethoscope, Calendar, Eye, ShieldCheck, Award } from 'lucide-react';
import TiltCard from './TiltCard';

const DoctorCard = ({
  doctor,
  isSaved = false,
  onToggleSave,
  onBookAppointment,
  onViewProfile
}) => {
  if (!doctor) return null;

  const ratingVal = Number(doctor.averageRating || doctor.rating || 4.5);
  const ratingDisplay = isNaN(ratingVal) ? '4.5' : ratingVal.toFixed(1);
  const reviewsCount = doctor.totalRatings || doctor.reviewsCount || 0;

  return (
    <TiltCard
      className="user-doctor-card-3d"
      glowColor="rgba(2, 132, 199, 0.14)"
      maxTilt={4.5}
      scale={1.02}
    >
      <div className="doc-card-inner">
        {/* Top Image & Actions */}
        <div className="doc-card-top">
          <div className="doc-avatar-container">
            <img
              src={
                doctor.profilePhoto ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name || 'Doctor')}&background=0d9488&color=fff&size=180`
              }
              alt={doctor.name}
              className="doc-avatar-img"
              loading="lazy"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name || 'Doctor')}&background=0d9488&color=fff&size=180`;
              }}
            />
            <span className="doc-online-status" title="Active Specialist" />
          </div>

          <button
            type="button"
            className={`doc-save-btn ${isSaved ? 'is-saved' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(doctor._id);
            }}
            title={isSaved ? 'Remove from saved' : 'Save doctor'}
            aria-label="Save doctor"
          >
            <Heart
              size={18}
              fill={isSaved ? '#ef4444' : 'none'}
              color={isSaved ? '#ef4444' : '#94a3b8'}
            />
          </button>
        </div>

        {/* Doctor Info */}
        <div className="doc-card-body">
          <div className="doc-name-row">
            <h3 className="doc-name">Dr. {doctor.name}</h3>
            <span className="doc-verified-tag">
              <ShieldCheck size={12} /> Verified
            </span>
          </div>

          <p className="doc-specialization">{doctor.specialization || 'General Physician'}</p>

          <div className="doc-rating-row">
            <div className="doc-rating-badge">
              <Star size={13} color="#f59e0b" fill="#f59e0b" />
              <strong>{ratingDisplay}</strong>
            </div>
            <span className="doc-reviews-count">({reviewsCount} reviews)</span>
          </div>

          <div className="doc-meta-chips">
            <div className="doc-meta-chip">
              <Award size={13} color="#0d9488" />
              <span>{doctor.experienceYears || 1}+ yrs exp</span>
            </div>
            <div className="doc-meta-chip">
              <span className="fee-symbol">₹</span>
              <span>₹{doctor.consultationFee || '500'} fee</span>
            </div>
          </div>

          {doctor.hospitalName && (
            <p className="doc-hospital-line">
              <MapPin size={13} color="#0284c7" />
              <span>{doctor.hospitalName}</span>
            </p>
          )}
        </div>

        {/* Doctor Action Buttons */}
        <div className="doc-card-actions">
          <button
            type="button"
            className="doc-btn-secondary"
            onClick={() => onViewProfile(doctor)}
          >
            <Eye size={14} />
            <span>Profile</span>
          </button>

          <button
            type="button"
            className="doc-btn-primary"
            onClick={() => onBookAppointment(doctor)}
          >
            <Calendar size={14} />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>
    </TiltCard>
  );
};

export default DoctorCard;
