import React, { useState } from 'react';
import { Activity, PhoneCall, ShieldAlert, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import ConfirmModal from './ConfirmModal';

const EmergencyControl = ({
  isActive = false,
  helpline = '',
  emergencyStats = {},
  onToggleEmergency,
  loading = false,
}) => {
  const [showConfirm, setShowConfirm] = useState(false);

  const handleToggleClick = () => {
    if (isActive) {
      // Prompt confirmation before deactivating critical emergency service
      setShowConfirm(true);
    } else {
      // Activating can be done immediately
      onToggleEmergency();
    }
  };

  const handleConfirmDeactivation = () => {
    setShowConfirm(false);
    onToggleEmergency();
  };

  return (
    <div className="hosp-panel-card emergency-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className={`hosp-panel-icon-box ${isActive ? 'red' : 'gray'}`}>
            <Activity size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>24/7 Emergency & Trauma Command</h3>
            <p style={{ margin: 0 }}>Emergency dispatch readiness & ambulance coordination.</p>
          </div>
        </div>

        <div className={`emergency-status-chip ${isActive ? 'active' : 'standby'}`}>
          <span className={`emergency-pulse-dot ${isActive ? 'pulse' : ''}`} />
          {isActive ? '24/7 ACTIVE' : 'STANDBY'}
        </div>
      </div>

      <div className="emergency-details-grid">
        <div className="emergency-metric-item">
          <span className="emergency-metric-label">Emergency Helpline</span>
          <strong className="emergency-metric-val">{helpline || '+91-1800-MED-EMRG'}</strong>
        </div>

        <div className="emergency-metric-item">
          <span className="emergency-metric-label">Avg Trauma Response</span>
          <strong className="emergency-metric-val">{emergencyStats.responseTime || '< 8 mins'}</strong>
        </div>

        <div className="emergency-metric-item">
          <span className="emergency-metric-label">Ambulances on Duty</span>
          <strong className="emergency-metric-val">{emergencyStats.ambulancesOnDuty || 4} Units</strong>
        </div>

        <div className="emergency-metric-item">
          <span className="emergency-metric-label">ICU Bed Occupancy</span>
          <strong className="emergency-metric-val">{emergencyStats.icuOccupancy || '85%'}</strong>
        </div>
      </div>

      <div className="emergency-action-footer">
        <button
          className={`hosp-3d-btn ${isActive ? 'btn-emergency-deactivate' : 'btn-emergency-activate'}`}
          onClick={handleToggleClick}
          disabled={loading}
        >
          {isActive ? 'Deactivate Emergency 24/7 Service' : '🚨 Activate Emergency 24/7 Dispatch'}
        </button>
      </div>

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={showConfirm}
        title="Deactivate 24/7 Emergency Service?"
        message="Deactivating will remove your hospital from real-time ambulance routing and emergency searches on MediFind. Are you sure you want to set Emergency to Standby?"
        confirmText="Yes, Deactivate"
        cancelText="Keep Active"
        confirmVariant="danger"
        onConfirm={handleConfirmDeactivation}
        onCancel={() => setShowConfirm(false)}
      />
    </div>
  );
};

export default EmergencyControl;
