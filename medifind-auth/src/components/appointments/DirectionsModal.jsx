import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  MapPin,
  Navigation,
  ExternalLink,
  Copy,
  Check,
  Car,
  Footprints,
  Compass,
} from 'lucide-react';
import useLiveLocation from '../../hooks/useLiveLocation';
import LiveGoogleMap from '../common/LiveGoogleMap';

const DirectionsModal = ({ appointment, onClose }) => {
  const [copied, setCopied] = useState(false);
  // Live user GPS location
  const { coords: userCoords, formatDistance, estimateDriveTime, getDistanceTo } = useLiveLocation();

  if (!appointment) return null;

  const doctor = appointment.doctor || {};
  const destinationName = doctor.hospitalName || `Dr. ${doctor.name}'s Clinic`;
  const address = doctor.clinicAddress || 'Hospital Road, Balurghat, West Bengal 733101';

  // Try to parse destination coordinates or default
  const destLat = doctor.location?.coordinates?.[1] || 25.2216; // Balurghat default
  const destLng = doctor.location?.coordinates?.[0] || 88.7644;

  const liveDistanceKm = getDistanceTo(destLat, destLng);
  const displayDist = formatDistance(liveDistanceKm);
  const displayDrive = estimateDriveTime(liveDistanceKm);

  // Turn-by-turn Google Maps URL with live GPS origin
  const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${userCoords.lat},${userCoords.lng}&destination=${encodeURIComponent(
    `${destinationName}, ${address}`
  )}`;

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(`${destinationName}, ${address}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="appt-modal-backdrop" onClick={onClose}>
      <motion.div
        className="appt-modal-box"
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '560px' }}
      >
        <div className="appt-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: 'rgba(2,132,199,0.1)',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Navigation size={18} />
            </div>
            <h3>Clinic & Hospital Live Navigation</h3>
          </div>
          <button className="appt-modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="appt-modal-body">
          {/* Destination Header */}
          <div
            style={{
              background: '#f8fafc',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              marginBottom: '0.85rem',
            }}
          >
            <h4 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: '#0f172a' }}>
              {destinationName}
            </h4>
            <p
              style={{
                margin: '0',
                fontSize: '0.85rem',
                color: '#64748b',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
              }}
            >
              <MapPin size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{address}</span>
            </p>
          </div>

          {/* Interactive Route Map Preview */}
          <div
            style={{
              marginBottom: '0.85rem',
              borderRadius: '14px',
              overflow: 'hidden',
              border: '1px solid #e2e8f0',
            }}
          >
            <LiveGoogleMap
              hospitals={[
                {
                  hospitalName: destinationName,
                  name: destinationName,
                  lat: destLat,
                  lng: destLng,
                  address: { city: address },
                },
              ]}
              centerCoords={{ lat: destLat, lng: destLng }}
              zoom={14}
              height="200px"
              showControls={false}
            />
          </div>

          {/* Real-time GPS Estimates */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              marginBottom: '0.85rem',
            }}
          >
            <div
              style={{
                background: 'rgba(2,132,199,0.06)',
                padding: '0.75rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid rgba(2,132,199,0.15)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#0284c7',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                <Car size={14} />
                <span>Live Travel Time</span>
              </div>
              <strong
                style={{
                  display: 'block',
                  fontSize: '1.05rem',
                  color: '#0f172a',
                  marginTop: '3px',
                }}
              >
                ~ {displayDrive}
              </strong>
            </div>

            <div
              style={{
                background: 'rgba(13,148,136,0.06)',
                padding: '0.75rem 0.85rem',
                borderRadius: '10px',
                border: '1px solid rgba(13,148,136,0.15)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: '#0d9488',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                <Compass size={14} />
                <span>GPS Distance</span>
              </div>
              <strong
                style={{
                  display: 'block',
                  fontSize: '1.05rem',
                  color: '#0f172a',
                  marginTop: '3px',
                }}
              >
                {displayDist}
              </strong>
            </div>
          </div>

          <p
            style={{
              fontSize: '0.78rem',
              color: '#64748b',
              margin: '0 0 0.5rem',
              lineHeight: '1.4',
            }}
          >
            💡 Click <strong>Open Google Maps Navigation</strong> below to start live turn-by-turn voice directions.
          </p>
        </div>

        <div className="appt-modal-footer">
          <button className="appt-btn-secondary" onClick={handleCopyAddress}>
            {copied ? <Check size={15} color="#10b981" /> : <Copy size={15} />}
            <span>{copied ? 'Address Copied!' : 'Copy Address'}</span>
          </button>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="appt-btn-primary"
          >
            <ExternalLink size={15} />
            <span>Open Google Maps Navigation</span>
          </a>
        </div>
      </motion.div>
    </div>
  );
};

export default DirectionsModal;
