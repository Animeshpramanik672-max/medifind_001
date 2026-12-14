import React, { useState } from 'react';
import {
  X,
  PhoneCall,
  MapPin,
  Navigation,
  Building2,
  Ambulance,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Bell,
} from 'lucide-react';
import { STATUS_BADGE_META } from '../../../services/sosService';

const WORKFLOW_BUTTONS = [
  { status: 'acknowledged', label: 'Acknowledge Request' },
  { status: 'ambulance_dispatched', label: 'Mark Dispatched' },
  { status: 'approaching', label: 'Mark Approaching' },
  { status: 'patient_reached', label: 'Patient Reached' },
  { status: 'resolved', label: 'Resolve Case' },
];

export default function EmergencyDetailsDrawer({
  details,
  loading,
  onClose,
  onUpdateStatus,
  onOpenAssignAmbulance,
  updating = false,
}) {
  const [statusNote, setStatusNote] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);

  if (!details && !loading) return null;

  const sos = details?.sosRequest;
  const nearbyHospitals = details?.nearbyHospitals || sos?.nearbyHospitalsSnapshot || [];
  const badge = sos ? STATUS_BADGE_META[sos.status] || { label: sos.status, tone: 'grey' } : null;
  const isClosed = sos && ['resolved', 'cancelled'].includes(sos.status);

  const handleStatusChange = async (nextStatus, hospitalId = undefined, customNote = '') => {
    if (!sos) return;
    await onUpdateStatus(sos._id, {
      status: nextStatus,
      note: customNote || statusNote.trim(),
      assignedHospitalId: hospitalId,
    });
    setStatusNote('');
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!sos || cancelReason.trim().length < 3) return;
    await onUpdateStatus(sos._id, {
      status: 'cancelled',
      reason: cancelReason.trim(),
    });
    setCancelReason('');
    setShowCancelBox(false);
  };

  return (
    <aside className="adm-drawer-backdrop" role="dialog" aria-modal="true">
      <div className="adm-drawer-panel">
        <div className="adm-drawer-head">
          <div>
            <span className="sos-step-badge">CASE COMMAND DRAWER</span>
            <h3>{sos ? sos.emergencyId : 'Loading SOS Case...'}</h3>
          </div>
          <button type="button" className="sos-modal-close" onClick={onClose} aria-label="Close drawer">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="adm-drawer-loading">
            <Loader2 size={24} className="sos-spin" />
            <span>Loading full emergency case, audit logs, and nearby hospitals...</span>
          </div>
        ) : (
          <div className="adm-drawer-body">
            {/* Status & Patient Summary */}
            <div className="adm-drawer-section">
              <div className="adm-drawer-status-row">
                <strong>{sos.emergencyLabel}</strong>
                <span className={`sos-status-chip tone-${badge.tone}`}>{badge.label}</span>
              </div>

              <div className="adm-kv-grid">
                <div>
                  <small>Patient</small>
                  <strong>{sos.patientDetails?.name}</strong>
                </div>
                <div>
                  <small>Callback Number</small>
                  <strong>{sos.callbackNumber || sos.patientDetails?.phone || 'N/A'}</strong>
                </div>
                <div>
                  <small>Blood Group</small>
                  <strong>{sos.patientDetails?.bloodGroup || 'Not specified'}</strong>
                </div>
                <div>
                  <small>Submitted At</small>
                  <strong>{new Date(sos.createdAt).toLocaleString()}</strong>
                </div>
              </div>

              {sos.patientDetails?.medicalNotes && (
                <div className="adm-medical-note">
                  <small>Patient Note:</small> {sos.patientDetails.medicalNotes}
                </div>
              )}

              <div className="adm-contact-btns">
                {(sos.callbackNumber || sos.patientDetails?.phone) && (
                  <a
                    href={`tel:${sos.callbackNumber || sos.patientDetails?.phone}`}
                    className="adm-call-btn"
                  >
                    <PhoneCall size={14} /> Call Patient
                  </a>
                )}
                {sos.location?.googleMapsUrl && (
                  <a
                    href={sos.location.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="adm-secondary-link"
                  >
                    <Navigation size={14} /> Google Maps
                  </a>
                )}
              </div>
            </div>

            {/* GPS Section */}
            <div className="adm-drawer-section">
              <h4>
                <MapPin size={15} /> Patient GPS Location
              </h4>
              <p className="adm-address-text">{sos.location?.address || 'Coordinates recorded'}</p>
              <div className="adm-coords-line">
                Lat: {sos.location?.coordinates?.[1]} • Lng: {sos.location?.coordinates?.[0]}
                {sos.location?.accuracy ? ` • Accuracy ±${sos.location.accuracy}m` : ''}
              </div>
            </div>

            {/* Coordinator Actions */}
            {!isClosed && (
              <div className="adm-drawer-section">
                <h4>
                  <CheckCircle2 size={15} /> Coordinator Actions
                </h4>

                <div className="adm-note-input-wrap">
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Optional coordinator status note (logged to audit history)"
                  />
                </div>

                <div className="adm-workflow-grid">
                  {WORKFLOW_BUTTONS.map((btn) => (
                    <button
                      key={btn.status}
                      type="button"
                      disabled={updating || sos.status === btn.status}
                      className={`adm-wf-btn ${btn.status === 'resolved' ? 'is-resolve' : ''}`}
                      onClick={() => handleStatusChange(btn.status)}
                    >
                      {btn.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    disabled={updating}
                    className="adm-wf-btn is-ambulance"
                    onClick={() => onOpenAssignAmbulance(sos)}
                  >
                    <Ambulance size={14} /> Assign / Dispatch Ambulance
                  </button>
                </div>

                <div className="adm-cancel-area">
                  <button
                    type="button"
                    className="adm-cancel-toggle"
                    onClick={() => setShowCancelBox((prev) => !prev)}
                  >
                    <XCircle size={14} /> Cancel Invalid or Duplicate Request
                  </button>

                  {showCancelBox && (
                    <form onSubmit={handleCancelSubmit} className="adm-cancel-form">
                      <input
                        type="text"
                        required
                        minLength={3}
                        placeholder="Mandatory audit reason for cancelling..."
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                      />
                      <button type="submit" disabled={updating || cancelReason.trim().length < 3}>
                        Confirm Cancel
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* Assigned Ambulance & Hospital */}
            {(sos.assignedHospital?.name || sos.assignedAmbulance?.vehicleNumber) && (
              <div className="adm-drawer-section">
                <h4>
                  <Ambulance size={15} /> Assigned Hospital & Ambulance
                </h4>
                {sos.assignedHospital?.name && (
                  <div className="adm-assigned-box">
                    <strong>Hospital: {sos.assignedHospital.name}</strong>
                    <span>{sos.assignedHospital.phone}</span>
                  </div>
                )}
                {sos.assignedAmbulance?.vehicleNumber && (
                  <div className="adm-assigned-box">
                    <strong>
                      Ambulance: {sos.assignedAmbulance.vehicleNumber} ({sos.assignedAmbulance.vehicleType})
                    </strong>
                    <span>
                      Driver: {sos.assignedAmbulance.driverName} • {sos.assignedAmbulance.driverPhone}
                      {sos.assignedAmbulance.etaMinutes ? ` • ETA ${sos.assignedAmbulance.etaMinutes} min` : ''}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Nearby Real Hospitals */}
            <div className="adm-drawer-section">
              <h4>
                <Building2 size={15} /> Nearby Hospitals ({nearbyHospitals.length})
              </h4>
              {nearbyHospitals.length === 0 ? (
                <p className="adm-muted">No hospitals found in nearby radius.</p>
              ) : (
                <div className="adm-nearby-hosp-list">
                  {nearbyHospitals.slice(0, 6).map((h, i) => (
                    <div key={h.hospitalId || i} className="adm-nearby-hosp-row">
                      <div>
                        <strong>{h.name}</strong>
                        <span>
                          {h.distanceKm != null ? `${h.distanceKm} km` : ''} •{' '}
                          {h.isVerifiedPartner ? 'Verified Partner' : 'Directory Listing'}
                        </span>
                      </div>
                      <div className="adm-nearby-hosp-actions">
                        {h.phone && (
                          <a href={`tel:${h.phone}`} className="adm-mini-link">
                            Call
                          </a>
                        )}
                        {!isClosed && h.hospitalId && (
                          <button
                            type="button"
                            className="adm-mini-btn"
                            disabled={updating}
                            onClick={() =>
                              handleStatusChange(
                                'hospital_contacted',
                                h.hospitalId,
                                `Contacted ${h.name} for emergency intake`
                              )
                            }
                          >
                            Contact Hospital
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notification & Status History */}
            <div className="adm-drawer-section">
              <h4>
                <Clock size={15} /> Status Audit Trail
              </h4>
              <div className="adm-audit-list">
                {(sos.statusHistory || []).map((entry, idx) => (
                  <div key={idx} className="adm-audit-row">
                    <strong>{entry.label}</strong>
                    <span>
                      {new Date(entry.timestamp).toLocaleTimeString()} • {entry.updatedByName} (
                      {entry.updatedByRole})
                    </span>
                    {entry.note && <p>{entry.note}</p>}
                  </div>
                ))}
              </div>
            </div>

            {Array.isArray(sos.notificationHistory) && sos.notificationHistory.length > 0 && (
              <div className="adm-drawer-section">
                <h4>
                  <Bell size={15} /> Notification Logs
                </h4>
                <div className="adm-audit-list">
                  {sos.notificationHistory.map((n) => (
                    <div key={n._id} className="adm-audit-row">
                      <strong>
                        {n.channel?.toUpperCase()} → {n.recipientName || n.recipientType}
                      </strong>
                      <span>Status: {n.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
