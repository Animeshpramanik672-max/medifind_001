import React from 'react';
import { Heart, Star, MapPin, Eye, ShieldCheck, Award, Plus } from 'lucide-react';

const DoctorCard = ({
  doctor,
  isSaved = false,
  onToggleSave,
  onBookAppointment,
  onViewProfile,
}) => {
  if (!doctor) return null;

  const ratingVal = Number(doctor.averageRating || doctor.rating || 4.5);
  const ratingDisplay = isNaN(ratingVal) ? '4.5' : ratingVal.toFixed(1);
  const reviewsCount = doctor.totalRatings || doctor.reviewsCount || 0;
  const fallbackAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    doctor.name || 'Doctor'
  )}&background=4285F4&color=fff&size=180`;

  return (
    <div className="user-doctor-card-3d doc-nora-shell">
      {/* Top gradient banner visible around the overlapping white sheet */}
      <div className="doc-nora-cover" />

      {/* Crisp overlapping inner white sheet */}
      <div className="doc-nora-sheet">
        {/* Identity Header: Circular Avatar + Name + Compact Pills */}
        <div className="doc-nora-header">
          <div className="doc-nora-avatar-wrap">
            <img
              src={doctor.profilePhoto || fallbackAvatar}
              alt={`Dr. ${doctor.name}`}
              className="doc-nora-avatar"
              loading="lazy"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = fallbackAvatar;
              }}
            />
            <span className="doc-online-status" title="Active Specialist" />
          </div>

          <div className="doc-nora-identity">
            <h3 className="doc-name">Dr. {doctor.name}</h3>
            <div className="doc-nora-pills">
              <span className="doc-nora-pill pill-spec">
                {doctor.specialization || 'General Physician'}
              </span>
              <span className="doc-nora-pill pill-verified">
                <ShieldCheck size={12} /> Verified
              </span>
              <span className="doc-nora-pill pill-rating">
                <Star size={11} color="#FBBC05" fill="#FBBC05" /> {ratingDisplay}
              </span>
            </div>
          </div>
        </div>

        {/* Middle Details Section (all existing metadata preserved) */}
        <div className="doc-nora-body">
          <p className="doc-nora-headline">
            <span className="doc-nora-inline-stat">
              <Award size={14} color="#34A853" />
              {doctor.experienceYears || 1}+ yrs exp
            </span>
            <span className="doc-nora-dot">•</span>
            <span className="doc-nora-inline-stat">₹{doctor.consultationFee || '500'} fee</span>
            <span className="doc-nora-dot">•</span>
            <span className="doc-nora-reviews">({reviewsCount} reviews)</span>
          </p>

          <p className="doc-nora-subtext">
            {doctor.hospitalName ? (
              <span className="doc-hospital-line">
                <MapPin size={13} color="#4285F4" />
                <span>{doctor.hospitalName}</span>
              </span>
            ) : (
              doctor.bio ||
              'Verified medical specialist available for clinic visits & instant booking.'
            )}
          </p>
        </div>

        {/* Bottom Action Row: Primary Pill CTA + Two Circular Icon Buttons */}
        <div className="doc-nora-actions">
          <button
            type="button"
            className="doc-nora-book-btn"
            onClick={() => onBookAppointment(doctor)}
          >
            <Plus size={16} />
            <span>Book Appointment</span>
          </button>

          <button
            type="button"
            className="doc-nora-circle-btn"
            onClick={() => onViewProfile(doctor)}
            title="View Profile"
            aria-label="View Doctor Profile"
          >
            <Eye size={16} />
          </button>

          <button
            type="button"
            className={`doc-nora-circle-btn ${isSaved ? 'is-saved' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(doctor._id);
            }}
            title={isSaved ? 'Remove from saved' : 'Save doctor'}
            aria-label="Save doctor"
          >
            <Heart
              size={16}
              fill={isSaved ? '#EA4335' : 'none'}
              color={isSaved ? '#EA4335' : 'currentColor'}
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default DoctorCard;
