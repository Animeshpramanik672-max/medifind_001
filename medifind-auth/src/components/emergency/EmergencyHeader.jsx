import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert, Radio, PhoneCall, Activity } from 'lucide-react';

export default function EmergencyHeader({
  title = 'Emergency Assistance',
  subtitle = 'Fast, real-time emergency coordination with MediFind Admin & nearby hospitals',
  backTo = '/dashboard',
  backLabel = 'Back to Dashboard',
  serviceStatus = null,
  socketConnected = false,
}) {
  const backendOnline = serviceStatus?.backendOnline;

  return (
    <header className="sos-header">
      <div className="sos-header-inner">
        <div className="sos-header-left">
          <Link to={backTo} className="sos-back-btn" aria-label={backLabel}>
            <ArrowLeft size={16} />
            <span>{backLabel}</span>
          </Link>

          <div className="sos-brand-row">
            <div className="sos-brand-mark">
              <ShieldAlert size={20} />
            </div>
            <div>
              <div className="sos-eyebrow">
                <span>MEDIFIND EMERGENCY RESPONSE</span>
              </div>
              <h1 className="sos-title">{title}</h1>
            </div>
          </div>
          {subtitle && <p className="sos-subtitle">{subtitle}</p>}
        </div>

        <div className="sos-header-right">
          <div className="sos-status-pills">
            <div
              className={`sos-status-pill ${
                backendOnline === true
                  ? 'is-online'
                  : backendOnline === false
                  ? 'is-offline'
                  : 'is-checking'
              }`}
              title="Real-time status reported by MediFind backend"
            >
              <Activity size={14} />
              <span>
                {backendOnline === true
                  ? 'Emergency Desk Online'
                  : backendOnline === false
                  ? 'Backend Unavailable'
                  : 'Checking Server...'}
              </span>
            </div>

            <div
              className={`sos-status-pill ${socketConnected ? 'is-online' : 'is-checking'}`}
              title="Live Socket.IO connection"
            >
              <Radio size={14} />
              <span>{socketConnected ? 'Live Sync Active' : 'Sync Standby'}</span>
            </div>
          </div>

          <div className="sos-india-helplines" aria-label="Direct emergency helplines in India">
            <a href="tel:112" className="sos-helpline-chip is-primary">
              <PhoneCall size={14} />
              <span>Call 112 (National)</span>
            </a>
            <a href="tel:108" className="sos-helpline-chip">
              <PhoneCall size={14} />
              <span>Call 108 (Ambulance)</span>
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
