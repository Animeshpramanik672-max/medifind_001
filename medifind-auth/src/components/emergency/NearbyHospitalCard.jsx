import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  PhoneCall,
  Navigation,
  BadgeCheck,
  Info,
  ExternalLink,
} from 'lucide-react';

export default function NearbyHospitalCard({ hospital, index = 0 }) {
  const lat = hospital?.coordinates?.[1];
  const lng = hospital?.coordinates?.[0];
  const directionsUrl =
    lat != null && lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
      : null;

  return (
    <article className="sos-hospital-card">
      <div className="sos-hospital-top">
        <div className="sos-hospital-title-group">
          <div className="sos-hospital-rank">{index + 1}</div>
          <div>
            <h4>{hospital.name}</h4>
            <div className="sos-hospital-badges">
              {hospital.isVerifiedPartner ? (
                <span className="sos-hosp-badge is-verified">
                  <BadgeCheck size={13} />
                  <span>Verified MediFind Hospital</span>
                </span>
              ) : (
                <span className="sos-hosp-badge is-directory">
                  <Info size={13} />
                  <span>Directory Listing (Unverified)</span>
                </span>
              )}

              {hospital.emergencyService && (
                <span className="sos-hosp-badge is-er">Emergency Unit Listed</span>
              )}
            </div>
          </div>
        </div>

        {hospital.distanceKm != null && (
          <div className="sos-distance-pill">{hospital.distanceKm} km away</div>
        )}
      </div>

      <div className="sos-hospital-meta">
        <div className="sos-hospital-line">
          <MapPin size={14} />
          <span>{hospital.address || 'Address not specified'}</span>
        </div>
        <div className="sos-hospital-line">
          <PhoneCall size={14} />
          <span>{hospital.phone || 'Contact phone not listed'}</span>
        </div>
      </div>

      <div className="sos-hospital-actions">
        {hospital.phone ? (
          <a href={`tel:${hospital.phone}`} className="sos-hosp-btn is-call">
            <PhoneCall size={14} />
            <span>Call Hospital</span>
          </a>
        ) : (
          <span className="sos-hosp-btn is-disabled">No Phone Listed</span>
        )}

        {directionsUrl && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sos-hosp-btn"
          >
            <Navigation size={14} />
            <span>Directions</span>
            <ExternalLink size={12} />
          </a>
        )}

        {hospital.hospitalId && (
          <Link to={`/hospitals/${hospital.hospitalId}`} className="sos-hosp-btn">
            <Building2 size={14} />
            <span>Hospital Profile</span>
          </Link>
        )}
      </div>
    </article>
  );
}
