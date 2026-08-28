import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Navigation, ExternalLink, Copy, Check, Car, Footprints, Building2 } from 'lucide-react';

const DirectionsModal = ({ appointment, onClose }) => {
  if (!appointment) return null;

  const [copied, setCopied] = useState(false);
  const doctor = appointment.doctor || {};
  const destinationName = doctor.hospitalName || `Dr. ${doctor.name}'s Clinic`;
  const address = doctor.clinicAddress || 'Hospital Road, Balurghat, West Bengal 733101';

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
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
        style={{ maxWidth: '520px' }}
      >
        <div className="appt-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(2,132,199,0.1)', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Navigation size={18} />
            </div>
            <h3>Clinic & Hospital Directions</h3>
          </div>
          <button className="appt-modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="appt-modal-body">
          {/* Destination Header */}
          <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.25rem' }}>
            <h4 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: '#0f172a' }}>{destinationName}</h4>
            <p style={{ margin: '0', fontSize: '0.85rem', color: '#64748b', display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
              <MapPin size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{address}</span>
            </p>
          </div>

          {/* Quick Estimates */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1.25rem' }}>
            <div style={{ background: 'rgba(2,132,199,0.06)', padding: '0.85rem', borderRadius: '10px', border: '1px solid rgba(2,132,199,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0284c7', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>
                <Car size={15} />
                <span>Estimated Drive</span>
              </div>
              <strong style={{ display: 'block', fontSize: '1.1rem', color: '#0f172a', marginTop: '4px' }}>
                ~ 12 - 18 mins
              </strong>
            </div>

            <div style={{ background: 'rgba(13,148,136,0.06)', padding: '0.85rem', borderRadius: '10px', border: '1px solid rgba(13,148,136,0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0d9488', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>
                <Footprints size={15} />
                <span>Travel Distance</span>
              </div>
              <strong style={{ display: 'block', fontSize: '1.1rem', color: '#0f172a', marginTop: '4px' }}>
                ~ 2.8 km
              </strong>
            </div>
          </div>

          <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 1rem', lineHeight: '1.4' }}>
            💡 Click <strong>Open Google Maps</strong> below to start turn-by-turn navigation or view live traffic conditions.
          </p>
        </div>

        <div className="appt-modal-footer">
          <button
            className="appt-btn-secondary"
            onClick={handleCopyAddress}
          >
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
            <span>Open in Google Maps</span>
          </a>
        </div>
      </motion.div>
    </div>
  );
};

export default DirectionsModal;
