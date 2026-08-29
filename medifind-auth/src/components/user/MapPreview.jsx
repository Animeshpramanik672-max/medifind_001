import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Compass,
  MapPin,
  Building2,
  Navigation,
  ExternalLink,
  Locate,
  Route,
  Activity,
} from 'lucide-react';
import LiveGoogleMap from '../common/LiveGoogleMap';

const MapPreview = ({
  hospitals = [],
  doctors = [],
  userLocation = '',
  userProfileLocation = null,
  onSelectHospital,
  onNavigateHospitals,
}) => {
  const [selectedHosp, setSelectedHosp] = useState(null);
  const [isVisible, setIsVisible] = useState(false);
  const mapSectionRef = useRef(null);

  // Lazy observation
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.1 }
    );

    if (mapSectionRef.current) {
      observer.observe(mapSectionRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const handleHospitalClick = (hosp) => {
    setSelectedHosp(hosp);
    if (onSelectHospital) {
      onSelectHospital(hosp);
    }
  };

  return (
    <section className="user-section map-preview-section" ref={mapSectionRef}>
      <div className="user-section-header-compact">
        <div>
          <div className="header-badge">LIVE GOOGLE MAPS & GPS</div>
          <h2 className="section-title">Healthcare Around You</h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#64748b' }}>
            Real-time GPS tracking, nearest hospital route navigation, and emergency center discovery.
          </p>
        </div>
        <div className="map-header-actions">
          <button className="user-btn-secondary-sm" onClick={onNavigateHospitals}>
            <Compass size={15} />
            <span>Open Full Directory</span>
          </button>
        </div>
      </div>

      <div className="map-preview-container" style={{ padding: '0', background: 'transparent' }}>
        {isVisible ? (
          <LiveGoogleMap
            hospitals={hospitals}
            userProfileLocation={userProfileLocation}
            onSelectHospital={handleHospitalClick}
            height="460px"
            showControls={true}
            autoTrackLocation={true}
          />
        ) : (
          <div
            style={{
              height: '460px',
              borderRadius: '20px',
              background: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94a3b8',
              gap: '10px',
            }}
          >
            <Activity className="animate-spin" size={20} />
            <span>Initializing Live Geolocation & Maps...</span>
          </div>
        )}
      </div>
    </section>
  );
};

export default MapPreview;
