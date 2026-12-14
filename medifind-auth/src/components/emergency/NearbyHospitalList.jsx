import React from 'react';
import { Building2, Loader2, RefreshCw } from 'lucide-react';
import NearbyHospitalCard from './NearbyHospitalCard';

export default function NearbyHospitalList({
  hospitals = [],
  loading = false,
  error = null,
  hasCoordinates = false,
  onRetry,
}) {
  return (
    <section className="sos-panel">
      <div className="sos-panel-header">
        <div>
          <span className="sos-step-badge">2DSPHERE DIRECTORY SEARCH</span>
          <h3>Nearby Hospitals</h3>
        </div>
        <div className="sos-hosp-count-row">
          <span className="sos-panel-meta">{hospitals.length} found nearby</span>
          {onRetry && hasCoordinates && (
            <button type="button" className="sos-link-btn" onClick={onRetry} disabled={loading}>
              <RefreshCw size={13} className={loading ? 'sos-spin' : ''} />
              <span>Refresh</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="sos-state-box">
          <Loader2 size={20} className="sos-spin" />
          <span>Querying registered hospitals near your coordinates...</span>
        </div>
      ) : error ? (
        <div className="sos-inline-error">{error}</div>
      ) : !hasCoordinates ? (
        <div className="sos-state-box">
          <Building2 size={20} />
          <span>Allow GPS or enter coordinates to discover nearby MediFind hospitals.</span>
        </div>
      ) : hospitals.length === 0 ? (
        <div className="sos-state-box">
          <Building2 size={20} />
          <div>
            <strong>No hospitals found within 25 km in the MediFind database.</strong>
            <p>Please call 112 or 108 immediately for regional ambulance coverage.</p>
          </div>
        </div>
      ) : (
        <div className="sos-hospital-grid">
          {hospitals.map((hosp, idx) => (
            <NearbyHospitalCard key={hosp.hospitalId || idx} hospital={hosp} index={idx} />
          ))}
        </div>
      )}
    </section>
  );
}
