import React, { useState } from 'react';
import { BedDouble, Plus, Minus, Check, RefreshCw, AlertCircle } from 'lucide-react';
import AnimatedCounter from './AnimatedCounter';

const BedCapacityPanel = ({
  totalBeds = 0,
  availableBeds = 0,
  onAdjustBeds,
  onSetCustomBeds,
  loading = false,
}) => {
  const [customInput, setCustomInput] = useState('');
  const [customError, setCustomError] = useState('');

  const occupiedBeds = Math.max(0, totalBeds - availableBeds);
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const availRate = 100 - occupancyRate;

  // Health state
  const getHealthState = () => {
    if (availRate >= 40) return { label: 'Healthy Capacity', color: '#10b981', bg: '#dcfce7', state: 'green' };
    if (availRate >= 20) return { label: 'Moderate Capacity', color: '#f59e0b', bg: '#fef3c7', state: 'yellow' };
    if (availRate >= 10) return { label: 'Low Availability', color: '#f97316', bg: '#ffedd5', state: 'orange' };
    return { label: 'Critical Capacity', color: '#ef4444', bg: '#fee2e2', state: 'red' };
  };

  const health = getHealthState();

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    setCustomError('');

    const val = parseInt(customInput, 10);
    if (isNaN(val)) {
      setCustomError('Please enter a valid whole number.');
      return;
    }
    if (val < 0) {
      setCustomError('Available beds cannot be negative.');
      return;
    }
    if (val > totalBeds) {
      setCustomError(`Available beds cannot exceed total beds (${totalBeds}).`);
      return;
    }

    onSetCustomBeds(val);
    setCustomInput('');
  };

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <BedDouble size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Live Inpatient Bed Operations</h3>
            <p style={{ margin: 0 }}>Real-time hospital bed allotment and occupancy controls.</p>
          </div>
        </div>

        <span
          className="hosp-capacity-health-badge"
          style={{ background: health.bg, color: health.color, borderColor: health.color }}
        >
          ● {health.label}
        </span>
      </div>

      <div className="hosp-capacity-grid">
        {/* Metric 1: Total Beds */}
        <div className="capacity-metric-box">
          <span className="metric-lbl">Total Capacity</span>
          <h2 className="metric-val">
            <AnimatedCounter value={totalBeds} />
          </h2>
          <small className="metric-sub">Registered ward beds</small>
        </div>

        {/* Metric 2: Available Beds */}
        <div className="capacity-metric-box highlight-emerald">
          <span className="metric-lbl">Available Beds</span>
          <h2 className="metric-val emerald-txt">
            <AnimatedCounter value={availableBeds} />
          </h2>
          <small className="metric-sub">{availRate}% Vacant for admission</small>
        </div>

        {/* Metric 3: Occupied Beds */}
        <div className="capacity-metric-box highlight-amber">
          <span className="metric-lbl">Occupied Beds</span>
          <h2 className="metric-val amber-txt">
            <AnimatedCounter value={occupiedBeds} />
          </h2>
          <small className="metric-sub">{occupancyRate}% Inpatient occupancy</small>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="hosp-occupancy-bar-wrap">
        <div className="occupancy-bar-labels">
          <span>Bed Occupancy Progress</span>
          <strong>{occupancyRate}% Occupied</strong>
        </div>
        <div className="occupancy-bar-track">
          <div
            className="occupancy-bar-fill"
            style={{
              width: `${occupancyRate}%`,
              background: health.color,
            }}
          />
        </div>
      </div>

      {/* Quick Capacity Control Buttons */}
      <div className="hosp-capacity-controls-section">
        <h4 className="controls-heading">Quick Operational Adjustments</h4>
        <div className="capacity-btn-row">
          <button
            className="hosp-3d-btn btn-add"
            onClick={() => onAdjustBeds(1)}
            disabled={loading || availableBeds >= totalBeds}
            title="Free 1 bed (Patient Discharged)"
          >
            <Plus size={16} /> +1 Available Bed
          </button>

          <button
            className="hosp-3d-btn btn-deduct"
            onClick={() => onAdjustBeds(-1)}
            disabled={loading || availableBeds <= 0}
            title="Deduct 1 bed (Patient Admitted)"
          >
            <Minus size={16} /> -1 Bed (Admitted)
          </button>

          <button
            className="hosp-3d-btn btn-add-five"
            onClick={() => onAdjustBeds(5)}
            disabled={loading || availableBeds >= totalBeds}
            title="Free 5 beds"
          >
            <Plus size={16} /> +5 Beds
          </button>
        </div>

        {/* Custom Bed Update Input */}
        <form className="custom-bed-form" onSubmit={handleCustomSubmit}>
          <div className="custom-input-group">
            <label>Set Exact Available Bed Count:</label>
            <div className="input-btn-combo">
              <input
                type="number"
                min="0"
                max={totalBeds}
                placeholder={`0 - ${totalBeds}`}
                value={customInput}
                onChange={(e) => {
                  setCustomInput(e.target.value);
                  setCustomError('');
                }}
                disabled={loading}
              />
              <button
                type="submit"
                className="hosp-3d-btn btn-update"
                disabled={loading || !customInput}
              >
                {loading ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />} Update Capacity
              </button>
            </div>
            {customError && (
              <p className="capacity-error-msg">
                <AlertCircle size={13} /> {customError}
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default BedCapacityPanel;
