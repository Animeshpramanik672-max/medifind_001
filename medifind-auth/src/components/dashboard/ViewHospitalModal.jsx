import React from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Building2,
  MapPin,
  Phone,
  Mail,
  Star,
  Activity,
  BedDouble,
  Stethoscope,
  Clock,
  ShieldCheck,
  Navigation,
  Share2,
  ExternalLink,
  Award,
  FileText,
} from 'lucide-react';
import './ViewHospitalModal.css';

const ViewHospitalModal = ({ hospital, onClose }) => {
  const [zoomedPhoto, setZoomedPhoto] = React.useState(null);

  if (!hospital) return null;

  const {
    _id,
    hospitalName,
    name,
    hospitalType,
    address,
    city,
    state,
    phone,
    email,
    registrationNumber,
    licenseNumber,
    description,
    services = [],
    specialties = [],
    numberOfBeds = 0,
    availableBeds = 0,
    numberOfDoctors = 0,
    emergencyService,
    emergencyAvailable,
    is24Hours,
    rating = 4.8,
    numReviews = 0,
    reviews = [],
    image,
    logo,
    pictures = [],
  } = hospital;

  const displayName = hospitalName || name || 'Hospital Facility';
  const displayCity = address?.city || city || 'Location not specified';
  const displayState = address?.state || state || '';
  const displayFullAddress = address?.fullAddress || `${displayCity}${displayState ? ', ' + displayState : ''}`;
  const isEmergencyActive = emergencyService || emergencyAvailable;
  const isDirectoryOnly = Boolean(
    hospital.isDirectoryListing ||
      hospital.isRegistered === false ||
      (String(_id || '').startsWith('osm_'))
  );

  const handleOpenDirections = (e) => {
    e.stopPropagation();
    const coords = hospital.location?.coordinates;
    let mapUrl;
    if (coords && coords.length === 2 && (coords[0] !== 0 || coords[1] !== 0)) {
      mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`;
    } else {
      const addressQuery = encodeURIComponent(
        `${displayName}, ${displayCity} ${address?.pinCode || ''}`
      );
      mapUrl = `https://www.google.com/maps/search/?api=1&query=${addressQuery}`;
    }
    window.open(mapUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="vhm-overlay" onClick={onClose}>
      <div className="vhm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Hero Header */}
        <div className="vhm-hero">
          {image ? (
            <img src={image} alt={displayName} className="vhm-hero-img" />
          ) : (
            <div className="vhm-hero-overlay" />
          )}
          <div className="vhm-hero-overlay" />

          <button className="vhm-close-btn" onClick={onClose} title="Close">
            <X size={20} />
          </button>

          <div className="vhm-hero-content">
            <div className="vhm-badges-top">
              {!isDirectoryOnly ? (
                <span className="vhm-badge-verified">
                  <ShieldCheck size={13} /> Verified & Accredited
                </span>
              ) : (
                <span className="vhm-badge-type">
                  Public Directory Listing (Not Registered)
                </span>
              )}
              {isEmergencyActive ? (
                <span className="vhm-badge-emergency">
                  <Activity size={13} /> 24/7 Emergency Care
                </span>
              ) : null}
              <span className="vhm-badge-type">{hospitalType || 'General Hospital'}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {logo && (
                <img
                  src={logo}
                  alt="Logo"
                  style={{ width: '44px', height: '44px', borderRadius: '10px', objectFit: 'cover', background: 'white', padding: '2px', border: '1px solid rgba(255,255,255,0.4)' }}
                />
              )}
              <h2 className="vhm-title" style={{ margin: 0 }}>{displayName}</h2>
            </div>
            <div className="vhm-location-subtitle" style={{ marginTop: '4px' }}>
              <MapPin size={15} />
              <span>{displayCity}{displayState ? `, ${displayState}` : ''}</span>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="vhm-body">
          {/* Quick Action Bar */}
          <div className="vhm-action-bar">
            {phone && (
              <a href={`tel:${phone}`} className="vhm-act-btn vhm-act-call">
                <Phone size={15} /> Call Helpline
              </a>
            )}
            <button className="vhm-act-btn vhm-act-dir" onClick={handleOpenDirections}>
              <Navigation size={15} /> Get Directions
            </button>
            {!isDirectoryOnly && _id && (
              <Link to={`/hospitals/${_id}`} className="vhm-act-btn vhm-act-full" onClick={onClose}>
                <ExternalLink size={15} /> Full Page
              </Link>
            )}
          </div>

          {/* Key Metrics Grid (Registered hospitals only) */}
          {!isDirectoryOnly && (
          <div className="vhm-metrics-grid">
            <div className="vhm-metric-card">
              <div className="vhm-metric-icon beds">
                <BedDouble size={20} />
              </div>
              <div>
                <div className="vhm-metric-val">
                  {availableBeds > 0 ? `${availableBeds} / ${numberOfBeds}` : `${numberOfBeds || 0}`}
                </div>
                <div className="vhm-metric-lbl">Available Beds</div>
              </div>
            </div>

            <div className="vhm-metric-card">
              <div className="vhm-metric-icon doctors">
                <Stethoscope size={20} />
              </div>
              <div>
                <div className="vhm-metric-val">{numberOfDoctors || 0}</div>
                <div className="vhm-metric-lbl">Active Doctors</div>
              </div>
            </div>

            <div className="vhm-metric-card">
              <div className="vhm-metric-icon rating">
                <Star size={20} fill="#FBBC05" stroke="#FBBC05" />
              </div>
              <div>
                <div className="vhm-metric-val">{Number(rating || 4.8).toFixed(1)} ★</div>
                <div className="vhm-metric-lbl">{numReviews || reviews.length || 0} Reviews</div>
              </div>
            </div>

            <div className="vhm-metric-card">
              <div className="vhm-metric-icon timing">
                <Clock size={20} />
              </div>
              <div>
                <div className="vhm-metric-val">{is24Hours ? '24 Hours' : 'Open Daily'}</div>
                <div className="vhm-metric-lbl">Operating Hours</div>
              </div>
            </div>
          </div>
          )}

          {/* Address & Contact Info Box */}
          <div className="vhm-section-box">
            <h4 className="vhm-section-title">
              <MapPin size={16} color="#4285F4" /> Location & Contact
            </h4>
            <div className="vhm-contact-list">
              <div className="vhm-contact-item">
                <MapPin size={15} color="#64748b" style={{ marginTop: '2px', flexShrink: 0 }} />
                <span>{displayFullAddress}</span>
              </div>
              <div className="vhm-contact-item">
                <Phone size={15} color="#64748b" style={{ marginTop: '2px', flexShrink: 0 }} />
                <span>{phone || 'Phone number not listed in public directory'}</span>
              </div>
              {email && (
                <div className="vhm-contact-item">
                  <Mail size={15} color="#64748b" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <span>{email}</span>
                </div>
              )}
              {(registrationNumber || licenseNumber) && (
                <div className="vhm-contact-item">
                  <Award size={15} color="#64748b" style={{ marginTop: '2px', flexShrink: 0 }} />
                  <span>Reg ID: {registrationNumber || licenseNumber}</span>
                </div>
              )}
            </div>
          </div>

          {/* Specialties */}
          {specialties && specialties.length > 0 && (
            <div className="vhm-section-box">
              <h4 className="vhm-section-title">
                <Stethoscope size={16} color="#4285F4" /> Medical Specialties
              </h4>
              <div className="vhm-chips-wrap">
                {specialties.map((spec, i) => (
                  <span key={i} className="vhm-chip specialty">
                    {typeof spec === 'string' ? spec : spec?.name || String(spec)}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Services & Facilities */}
          {services && services.length > 0 && (
            <div className="vhm-section-box">
              <h4 className="vhm-section-title">
                <Activity size={16} color="#34A853" /> Services & Facilities
              </h4>
              <div className="vhm-chips-wrap">
                {services
                  .map((s) => {
                    if (typeof s === 'string') return s;
                    if (s && typeof s === 'object' && s.name && s.available !== false) return s.name;
                    return null;
                  })
                  .filter(Boolean)
                  .map((srvName, i) => (
                    <span key={i} className="vhm-chip service">
                      ✓ {srvName}
                    </span>
                  ))}
              </div>
            </div>
          )}

          {/* Description */}
          {description && (
            <div className="vhm-section-box">
              <h4 className="vhm-section-title">
                <FileText size={16} color="#4285F4" /> About Facility
              </h4>
              <p className="vhm-desc-text">{description}</p>
            </div>
          )}

          {/* Patient Reviews Preview */}
          {reviews && reviews.length > 0 && (
            <div className="vhm-section-box">
              <h4 className="vhm-section-title">
                <Star size={16} color="#FBBC05" /> Patient Reviews ({reviews.length})
              </h4>
              <div className="vhm-reviews-list">
                {reviews.slice(0, 3).map((rev, idx) => (
                  <div key={idx} className="vhm-review-item">
                    <div className="vhm-review-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {rev.userPhoto ? (
                          <img src={rev.userPhoto} alt={rev.userName} style={{ width: '22px', height: '22px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : null}
                        <span className="vhm-review-user">{rev.userName || 'Verified Patient'}</span>
                      </div>
                      <span className="vhm-review-stars">
                        {'★'.repeat(rev.rating || 5)}
                      </span>
                    </div>
                    {rev.comment && <p className="vhm-review-comment">{rev.comment}</p>}
                    {rev.reviewPicture && (
                      <div style={{ marginTop: '8px' }}>
                        <img
                          src={rev.reviewPicture}
                          alt="Patient review attachment"
                          style={{ maxWidth: '120px', maxHeight: '80px', borderRadius: '6px', objectFit: 'cover', cursor: 'pointer', border: '1px solid #e2e8f0' }}
                          onClick={() => setZoomedPhoto(rev.reviewPicture)}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="vhm-footer">
          <button className="vhm-act-btn vhm-act-full" onClick={onClose}>
            Close
          </button>
          {!isDirectoryOnly && _id && (
            <Link to={`/hospitals/${_id}`} className="vhm-act-btn vhm-act-call" onClick={onClose}>
              Open Hospital Profile
            </Link>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {zoomedPhoto && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
          onClick={() => setZoomedPhoto(null)}
        >
          <div style={{ position: 'relative', maxWidth: '85vw', maxHeight: '85vh' }}>
            <img src={zoomedPhoto} alt="Zoomed review attachment" style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: '12px', objectFit: 'contain' }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewHospitalModal;
