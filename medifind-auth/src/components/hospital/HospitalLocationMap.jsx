import React, { useState } from 'react';
import { MapPin, Navigation, Compass, ExternalLink, Check } from 'lucide-react';

const HospitalLocationMap = ({ hospitalData, onEditLocation }) => {
  const lat = hospitalData?.location?.coordinates?.[1] || 22.5726; // Default to Kolkata coordinates if not set
  const lng = hospitalData?.location?.coordinates?.[0] || 88.3639;

  const mapUrl = `https://www.google.com/maps?q=${lat},${lng}&hl=en&z=15&output=embed`;

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Compass size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Interactive Geolocation & Maps</h3>
            <p style={{ margin: 0 }}>Live GPS coordinates used for patient emergency discovery and distance routing.</p>
          </div>
        </div>

        <button className="hosp-hero-btn secondary" onClick={onEditLocation} style={{ padding: '7px 14px', fontSize: '0.8rem' }}>
          <MapPin size={14} /> Update Coordinates
        </button>
      </div>

      <div className="hosp-map-wrapper">
        <iframe
          title="Hospital Location Map"
          src={mapUrl}
          width="100%"
          height="320"
          style={{ border: 0, borderRadius: '16px' }}
          allowFullScreen=""
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />

        <div className="hosp-map-coordinates-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Navigation size={16} color="#0284c7" />
            <span>
              Latitude: <strong>{lat}</strong>, Longitude: <strong>{lng}</strong>
            </span>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="open-google-maps-link"
          >
            Open in Google Maps <ExternalLink size={13} />
          </a>
        </div>
      </div>
    </div>
  );
};

export default HospitalLocationMap;
