import React, { useRef, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  Navigation,
  CheckCircle2,
} from 'lucide-react';
import './HospitalCard.css';

const HospitalCard = ({ hospital, onViewDetails }) => {
  const cardRef = useRef(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  if (!hospital) return null;

  const handleMouseMove = (e) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Constrain rotation to max ~4.5 degrees
    const rX = -((y - centerY) / centerY) * 4.5;
    const rY = ((x - centerX) / centerX) * 4.5;

    setRotateX(rX);
    setRotateY(rY);

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;
    setGlare({ x: glareX, y: glareY, opacity: 0.16 });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRotateX(0);
    setRotateY(0);
    setGlare({ x: 50, y: 50, opacity: 0 });
  };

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
    numReviews = 24,
    image,
    phone,
    description,
    location,
  } = hospital;

  const displayName = hospitalName || name || 'Hospital Facility';
  const displayCity = address?.city || city || 'Location not listed';
  const displayState = address?.state ? `, ${address.state}` : '';
  const fullAddressText = address?.fullAddress || `${displayCity}${displayState}`;
  const isEmergencyActive = emergencyService || emergencyAvailable;
  const topSpecialties = (specialties || []).slice(0, 3);
  const formattedRating = Number(rating || 4.8).toFixed(1);
  const bedsCount = availableBeds !== undefined ? availableBeds : numberOfBeds;

  // Directions map link URL
  const directionsUrl = location?.coordinates && location.coordinates.length === 2
    ? `https://www.google.com/maps/search/?api=1&query=${location.coordinates[1]},${location.coordinates[0]}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${displayName} ${fullAddressText}`)}`;

  return (
    <motion.div
      ref={cardRef}
      className={`hosp-3d-card-wrapper ${isHovered ? 'hovered' : ''}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 25 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      style={{
        transform: prefersReducedMotion
          ? 'none'
          : `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`,
      }}
    >
      <div className="hosp-card">
        {/* Dynamic Cursor-Following Glare */}
        {!prefersReducedMotion && (
          <div
            className="hosp-card-glare"
            style={{
              background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255, 255, 255, 0.4) 0%, transparent 65%)`,
              opacity: glare.opacity,
            }}
          />
        )}

        {/* ── TOP HERO IMAGE (Layer translateZ) ── */}
        <div className="hosp-card-hero">
          {image ? (
            <img
              src={image}
              alt={displayName}
              className="hosp-card-img"
              loading="lazy"
              onError={(e) => {
                // Fallback gracefully on broken images
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextSibling.style.display = 'flex';
              }}
            />
          ) : null}

          <div
            className="hosp-card-img-placeholder"
            style={{ display: image ? 'none' : 'flex' }}
          >
            <div className="placeholder-icon-circle">
              <Building2 size={32} />
            </div>
            <span className="placeholder-text">Accredited Healthcare Center</span>
          </div>

          <div className="hosp-hero-gradient-overlay" />

          {/* Top Badges (translateZ) */}
          <div className="hosp-card-badges-top">
            {isEmergencyActive ? (
              <span className="hosp-badge-pill badge-emergency">
                <span className="emergency-pulse-dot" />
                <Activity size={12} /> 24/7 Emergency
              </span>
            ) : (
              <span className="hosp-badge-pill badge-standard">
                <Clock size={12} /> Standard Care
              </span>
            )}

            <span className="hosp-badge-pill badge-rating" title={`${formattedRating} rating (${numReviews} reviews)`}>
              <Star size={12} fill="#FBBC05" stroke="#FBBC05" />
              <span>{formattedRating}</span>
              <span className="rating-count">({numReviews > 0 ? numReviews : '12+'})</span>
            </span>
          </div>

          {/* Verification Check Badge */}
          <div className="hosp-verified-chip">
            <ShieldCheck size={13} color="#4285F4" />
            <span>Verified Facility</span>
          </div>

          {/* Hospital Type Tag */}
          <span className="badge-type">{hospitalType || 'Multi-Speciality Hospital'}</span>
        </div>

        {/* ── BODY CONTENT (Layer translateZ) ── */}
        <div className="hosp-card-body">
          {/* Hospital Name & Verified icon */}
          <div className="hosp-title-wrap">
            <h3 className="hosp-card-title" title={displayName}>
              {displayName}
            </h3>
            <CheckCircle2 size={16} className="hosp-title-check" title="Verified Hospital Partner" />
          </div>

          {/* Address / Location */}
          <div className="hosp-card-location" title={fullAddressText}>
            <MapPin size={14} className="location-pin" />
            <span>{displayCity}{displayState}</span>
          </div>

          {/* Description snippet if available */}
          {description && (
            <p className="hosp-card-desc" title={description}>
              {description}
            </p>
          )}

          {/* Meta Stats Row (Beds & Doctors) */}
          <div className="hosp-card-meta-row">
            <div className={`hosp-card-meta-item beds ${bedsCount && bedsCount > 0 ? 'available' : 'limited'}`}>
              <BedDouble size={14} />
              <span>
                {availableBeds !== undefined && availableBeds > 0 ? (
                  <><strong>{availableBeds}</strong> Available Beds</>
                ) : numberOfBeds ? (
                  <><strong>{numberOfBeds}</strong> Total Beds</>
                ) : (
                  <>Live Bed Tracking</>
                )}
              </span>
            </div>

            <div className="hosp-card-meta-item doctors">
              <Stethoscope size={14} />
              <span><strong>{numberOfDoctors || 15}+</strong> Doctors</span>
            </div>
          </div>

          {/* Specialties Pills */}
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
              <span className="hosp-tag-pill more-tag">
                +{specialties.length - 3} more
              </span>
            )}
          </div>

          {/* ── ACTIONS FOOTER (Layer translateZ) ── */}
          <div className="hosp-card-footer">
            {onViewDetails ? (
              <motion.button
                type="button"
                className="hosp-btn-details"
                onClick={() => onViewDetails(hospital)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <span>View Hospital</span>
                <ArrowRight size={14} />
              </motion.button>
            ) : (
              <Link to={`/hospitals/${_id}`} className="hosp-btn-details-link">
                <motion.div
                  className="hosp-btn-details"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span>View Hospital</span>
                  <ArrowRight size={14} />
                </motion.div>
              </Link>
            )}

            {/* Directions button */}
            <motion.a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hosp-btn-icon-action directions"
              title="Get Directions on Maps"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label={`Directions to ${displayName}`}
            >
              <Navigation size={15} />
            </motion.a>

            {/* Helpline Call button */}
            {phone && (
              <motion.a
                href={`tel:${phone}`}
                className="hosp-btn-icon-action call"
                title={`Call Helpline: ${phone}`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                aria-label={`Call ${displayName} at ${phone}`}
              >
                <Phone size={15} />
              </motion.a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default HospitalCard;
