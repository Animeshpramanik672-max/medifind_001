import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, ShieldCheck, Loader2, MapPinOff, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function SOSActionCard({
  selectedCategory,
  gpsState,
  submitting,
  activeSos,
  error,
  onRequestClick,
}) {
  const hasLocation =
    gpsState?.latitude != null &&
    gpsState?.longitude != null &&
    !Number.isNaN(Number(gpsState.latitude)) &&
    !Number.isNaN(Number(gpsState.longitude));

  const disabled = submitting || !hasLocation;

  return (
    <motion.section
      className="sos-action-card"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      {activeSos && (
        <div className="sos-active-banner">
          <div>
            <strong>Active SOS Request in Progress ({activeSos.emergencyId})</strong>
            <p>
              Current status: <span className="sos-inline-status">{activeSos.status?.replace(/_/g, ' ')}</span>.
              Track live updates or manage your active request.
            </p>
          </div>
          <Link to={`/emergency/track/${activeSos._id}`} className="sos-track-link-btn">
            <span>Open Live Tracking</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      )}

      <div className="sos-action-grid">
        <div className="sos-action-info">
          <span className="sos-card-kicker">IMMEDIATE RESPONSE</span>
          <h2>One-Tap Emergency Alert</h2>
          <p className="sos-action-lead">
            Sending an SOS immediately records your emergency in MediFind, shares your verified GPS
            location with our Admin Command Center, finds nearby hospitals, and notifies your saved
            emergency contact when messaging is configured.
          </p>

          <ul className="sos-action-checklist">
            <li>
              <ShieldCheck size={16} />
              <span>
                Selected type: <strong>{selectedCategory?.label || 'Critical Emergency'}</strong>
              </span>
            </li>
            <li>
              <ShieldCheck size={16} />
              <span>
                Submitting an SOS alerts coordinators first — ambulance dispatch is confirmed separately once assigned.
              </span>
            </li>
          </ul>

          {!hasLocation && (
            <div className="sos-location-warning">
              <MapPinOff size={16} />
              <span>
                Valid GPS coordinates are required before sending an SOS. Allow location access or pin your location below.
              </span>
            </div>
          )}

          {error && <div className="sos-inline-error">{error}</div>}
        </div>

        <div className="sos-button-stage">
          <div className="sos-pulse-wrapper">
            {!disabled && <span className="sos-pulse-ring" aria-hidden="true" />}
            <motion.button
              type="button"
              className={`sos-main-btn ${disabled ? 'is-disabled' : ''}`}
              onClick={onRequestClick}
              disabled={disabled}
              whileHover={disabled ? {} : { scale: 1.02 }}
              whileTap={disabled ? {} : { scale: 0.97 }}
            >
              {submitting ? (
                <>
                  <Loader2 size={24} className="sos-spin" />
                  <span>SUBMITTING SOS...</span>
                </>
              ) : (
                <>
                  <AlertTriangle size={26} />
                  <span>REQUEST EMERGENCY HELP</span>
                </>
              )}
            </motion.button>
          </div>
          <span className="sos-button-hint">
            A quick confirmation prompt will appear to prevent accidental alerts.
          </span>
        </div>
      </div>
    </motion.section>
  );
}
