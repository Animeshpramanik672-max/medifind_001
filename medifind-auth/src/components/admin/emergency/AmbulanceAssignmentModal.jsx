import React, { useState, useEffect } from 'react';
import { X, Ambulance, Plus, Loader2 } from 'lucide-react';

export default function AmbulanceAssignmentModal({
  isOpen,
  sosRequest,
  ambulances = [],
  nearbyHospitals = [],
  onClose,
  onAssign,
  onRegisterAmbulance,
  submitting = false,
}) {
  const [selectedAmbulanceId, setSelectedAmbulanceId] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('');
  const [etaMinutes, setEtaMinutes] = useState('');
  const [dispatchImmediately, setDispatchImmediately] = useState(true);

  // Manual verified partner entry when selecting an external/hospital-confirmed dispatch
  const [manualMode, setManualMode] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('Basic Life Support');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [providerName, setProviderName] = useState('Hospital Emergency Unit');

  // Quick register real unit into MongoDB Ambulance collection
  const [showRegister, setShowRegister] = useState(false);
  const [newUnitCode, setNewUnitCode] = useState('');
  const [registering, setRegistering] = useState(false);
  const [formError, setFormError] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    const available = ambulances.filter((a) => a.status === 'available');
    setSelectedAmbulanceId(available[0]?._id || '');
    setManualMode(available.length === 0);
    setSelectedHospitalId(
      sosRequest?.assignedHospital?.hospitalId || nearbyHospitals[0]?.hospitalId || ''
    );
  }, [isOpen, sosRequest?._id, ambulances.length]);

  if (!isOpen || !sosRequest) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    if (!manualMode && !selectedAmbulanceId) {
      setFormError('Select a registered ambulance unit or switch to verified manual dispatch.');
      return;
    }

    if (manualMode && (!vehicleNumber.trim() || !driverName.trim() || !driverPhone.trim())) {
      setFormError('Vehicle number, driver name, and driver phone are required.');
      return;
    }

    try {
      await onAssign(sosRequest._id, {
        ambulanceId: manualMode ? null : selectedAmbulanceId,
        hospitalId: selectedHospitalId || null,
        providerType: manualMode ? 'partner_fleet' : 'internal_hospital',
        providerName: providerName.trim(),
        vehicleNumber: vehicleNumber.trim(),
        vehicleType,
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        etaMinutes: etaMinutes ? Number(etaMinutes) : null,
        dispatchImmediately,
      });
      onClose();
    } catch (err) {
      setFormError(err.message || 'Failed to assign ambulance.');
    }
  };

  const handleRegisterUnit = async () => {
    if (!newUnitCode.trim() || !vehicleNumber.trim() || !driverName.trim() || !driverPhone.trim()) {
      setFormError('Unit code, vehicle number, driver name, and driver phone are required.');
      return;
    }
    setRegistering(true);
    setFormError(null);
    try {
      const created = await onRegisterAmbulance({
        unitCode: newUnitCode.trim(),
        vehicleNumber: vehicleNumber.trim(),
        vehicleType,
        driverName: driverName.trim(),
        driverPhone: driverPhone.trim(),
        hospitalId: selectedHospitalId || null,
        providerName: providerName.trim(),
      });
      if (created?._id) {
        setSelectedAmbulanceId(created._id);
        setManualMode(false);
        setShowRegister(false);
        setNewUnitCode('');
      }
    } catch (err) {
      setFormError(err.message || 'Could not register ambulance unit.');
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="sos-modal-backdrop" role="dialog" aria-modal="true">
      <div className="sos-modal-card">
        <div className="sos-modal-header">
          <div className="sos-modal-icon">
            <Ambulance size={22} />
          </div>
          <div>
            <h3>Assign Ambulance — {sosRequest.emergencyId}</h3>
            <p>Assign a registered MongoDB fleet unit or confirmed hospital dispatch</p>
          </div>
          <button type="button" className="sos-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="adm-assign-form">
          {formError && <div className="sos-inline-error">{formError}</div>}

          <div className="adm-mode-tabs">
            <button
              type="button"
              className={!manualMode ? 'is-active' : ''}
              onClick={() => setManualMode(false)}
            >
              Registered Fleet ({ambulances.length})
            </button>
            <button
              type="button"
              className={manualMode ? 'is-active' : ''}
              onClick={() => setManualMode(true)}
            >
              Verified Manual Dispatch
            </button>
          </div>

          {!manualMode ? (
            <div className="sos-field">
              <label>Select Registered Ambulance Unit</label>
              <select
                value={selectedAmbulanceId}
                onChange={(e) => setSelectedAmbulanceId(e.target.value)}
              >
                <option value="">-- Choose fleet unit --</option>
                {ambulances.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.unitCode} • {a.vehicleNumber} ({a.vehicleType}) — {a.driverName} [{a.status}]
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="adm-manual-dispatch-grid">
              {showRegister && (
                <div className="sos-field">
                  <label>Fleet Unit Code *</label>
                  <input
                    type="text"
                    value={newUnitCode}
                    onChange={(e) => setNewUnitCode(e.target.value)}
                    placeholder="e.g. AMB-KOL-01"
                  />
                </div>
              )}
              <div className="sos-field">
                <label>Vehicle Number *</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="e.g. WB02AB1234"
                />
              </div>
              <div className="sos-field">
                <label>Ambulance Type</label>
                <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}>
                  <option value="Basic Life Support">Basic Life Support</option>
                  <option value="Advanced Life Support">Advanced Life Support</option>
                  <option value="Cardiac Care Unit">Cardiac Care Unit</option>
                  <option value="Neonatal Ambulance">Neonatal Ambulance</option>
                  <option value="Patient Transport">Patient Transport</option>
                </select>
              </div>
              <div className="sos-field">
                <label>Driver Name *</label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Confirmed driver full name"
                />
              </div>
              <div className="sos-field">
                <label>Driver Phone *</label>
                <input
                  type="tel"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  placeholder="Driver contact number"
                />
              </div>
              <div className="sos-field">
                <label>Provider / Hospital Unit Name</label>
                <input
                  type="text"
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                />
              </div>
            </div>
          )}

          {manualMode && (
            <div className="adm-register-toggle-row">
              {!showRegister ? (
                <button
                  type="button"
                  className="sos-link-btn"
                  onClick={() => setShowRegister(true)}
                >
                  <Plus size={14} /> Also save this vehicle to Fleet Database
                </button>
              ) : (
                <button
                  type="button"
                  className="adm-save-fleet-btn"
                  onClick={handleRegisterUnit}
                  disabled={registering}
                >
                  {registering ? 'Saving...' : 'Save Unit to Ambulance Registry'}
                </button>
              )}
            </div>
          )}

          <div className="adm-two-field-row">
            <div className="sos-field">
              <label>Receiving / Coordinating Hospital</label>
              <select
                value={selectedHospitalId}
                onChange={(e) => setSelectedHospitalId(e.target.value)}
              >
                <option value="">-- Optional --</option>
                {nearbyHospitals.map((h, i) => (
                  <option key={h.hospitalId || i} value={h.hospitalId || ''}>
                    {h.name} {h.distanceKm != null ? `(${h.distanceKm} km)` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="sos-field">
              <label>Estimated ETA (Minutes)</label>
              <input
                type="number"
                min="1"
                max="180"
                value={etaMinutes}
                onChange={(e) => setEtaMinutes(e.target.value)}
                placeholder="e.g. 12"
              />
            </div>
          </div>

          <label className="adm-checkbox-row">
            <input
              type="checkbox"
              checked={dispatchImmediately}
              onChange={(e) => setDispatchImmediately(e.target.checked)}
            />
            <span>Confirm ambulance has been dispatched immediately</span>
          </label>

          <div className="sos-modal-actions">
            <button type="button" className="sos-btn-cancel" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="sos-btn-confirm-red" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={15} className="sos-spin" />
                  <span>Assigning...</span>
                </>
              ) : (
                <span>Confirm Assignment</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
