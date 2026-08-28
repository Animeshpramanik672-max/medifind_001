import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Map, MapPin, Building2, Stethoscope, Navigation, Phone, ExternalLink, Activity, Eye, Compass } from 'lucide-react';
import TiltCard from './TiltCard';

const MapPreview = ({
  hospitals = [],
  doctors = [],
  userLocation = '',
  onSelectHospital,
  onNavigateHospitals
}) => {
  const [selectedPin, setSelectedPin] = useState(null);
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
      { threshold: 0.15 }
    );

    if (mapSectionRef.current) {
      observer.observe(mapSectionRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const sampleHospitals = hospitals.slice(0, 6);

  return (
    <section className="user-section map-preview-section" ref={mapSectionRef}>
      <div className="user-section-header-compact">
        <div>
          <div className="header-badge">GEOSPATIAL DIRECTORY</div>
          <h2 className="section-title">Healthcare Around You</h2>
        </div>
        <div className="map-header-actions">
          <button className="user-btn-secondary-sm" onClick={onNavigateHospitals}>
            <Compass size={15} />
            <span>Open Full Directory</span>
          </button>
        </div>
      </div>

      <div className="map-preview-container">
        {/* Interactive Map Visual Stage */}
        <div className="map-preview-canvas">
          {/* Grid Overlay */}
          <div className="map-canvas-grid" />
          <div className="map-radar-pulse" />

          {/* User Location Marker */}
          <div className="map-user-pin" style={{ top: '48%', left: '46%' }}>
            <div className="user-pin-pulse" />
            <div className="user-pin-icon" title="Your Approximate Location">
              <Navigation size={14} color="#ffffff" />
            </div>
            <span className="user-pin-label">You Are Here</span>
          </div>

          {/* Hospital Markers */}
          {isVisible &&
            sampleHospitals.map((hosp, idx) => {
              const isSelected = selectedPin?._id === hosp._id;
              const isEmergency = hosp.emergencyService || hosp.emergencyAvailable;

              // Pre-calculated relative layout offsets
              const pinOffsets = [
                { top: '25%', left: '28%' },
                { top: '32%', left: '68%' },
                { top: '65%', left: '30%' },
                { top: '68%', left: '62%' },
                { top: '20%', left: '50%' },
                { top: '75%', left: '45%' },
              ];
              const pos = pinOffsets[idx % pinOffsets.length];

              return (
                <div
                  key={hosp._id || idx}
                  className={`map-hosp-pin ${isEmergency ? 'emergency-pin' : ''} ${isSelected ? 'selected' : ''}`}
                  style={pos}
                  onClick={() => setSelectedPin(isSelected ? null : hosp)}
                >
                  <div className="pin-pulse-wave" />
                  <div className="pin-icon-badge">
                    <Building2 size={13} />
                  </div>
                  <span className="pin-name-tag">{hosp.hospitalName || hosp.name || 'Hospital'}</span>
                </div>
              );
            })}

          {/* Selected Hospital Detail Overlay Popup */}
          {selectedPin && (
            <motion.div
              className="map-popup-card"
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92 }}
            >
              <div className="map-popup-head">
                <div className="map-popup-title-group">
                  <div className="map-popup-avatar">
                    <Building2 size={18} color="#0d9488" />
                  </div>
                  <div>
                    <h4>{selectedPin.hospitalName || selectedPin.name}</h4>
                    <p className="map-popup-city">
                      <MapPin size={12} /> {selectedPin.address?.city || selectedPin.city || 'India'} • {selectedPin.hospitalType || 'Facility'}
                    </p>
                  </div>
                </div>
                <button className="map-popup-close" onClick={() => setSelectedPin(null)}>
                  ×
                </button>
              </div>

              <div className="map-popup-stats">
                <div className="popup-stat-chip">
                  <strong>{selectedPin.availableBeds ?? selectedPin.numberOfBeds ?? '—'}</strong>
                  <small>Available Beds</small>
                </div>
                <div className="popup-stat-chip">
                  <strong style={{ color: selectedPin.emergencyService || selectedPin.emergencyAvailable ? '#10b981' : '#64748b' }}>
                    {selectedPin.emergencyService || selectedPin.emergencyAvailable ? '24/7 Active' : 'Regular'}
                  </strong>
                  <small>Emergency Unit</small>
                </div>
              </div>

              <div className="map-popup-actions">
                <button
                  className="map-popup-btn primary"
                  onClick={() => {
                    if (onSelectHospital) onSelectHospital(selectedPin);
                  }}
                >
                  <Eye size={14} />
                  <span>View Details</span>
                </button>

                {selectedPin.address?.googleMapsUrl || (selectedPin.address?.city && selectedPin.hospitalName) ? (
                  <a
                    href={
                      selectedPin.address?.googleMapsUrl ||
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${selectedPin.hospitalName} ${selectedPin.address?.city || ''}`
                      )}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="map-popup-btn secondary"
                  >
                    <Navigation size={14} />
                    <span>Get Directions</span>
                  </a>
                ) : null}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};

export default MapPreview;
