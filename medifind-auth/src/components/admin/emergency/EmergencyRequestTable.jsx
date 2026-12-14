import React from 'react';
import { Eye, CheckCircle2, Ambulance, PhoneCall, MapPin, AlertTriangle } from 'lucide-react';
import { STATUS_BADGE_META } from '../../../services/sosService';

export default function EmergencyRequestTable({
  requests = [],
  selectedId,
  onSelect,
  onQuickAcknowledge,
  onOpenAssignAmbulance,
}) {
  if (requests.length === 0) {
    return (
      <div className="adm-sos-empty">
        <CheckCircle2 size={22} />
        <strong>No active SOS requests in this queue.</strong>
        <p>Incoming patient SOS alerts will appear here instantaneously via Socket.IO.</p>
      </div>
    );
  }

  return (
    <div className="adm-sos-table-wrap">
      <table className="adm-sos-table">
        <thead>
          <tr>
            <th>Request ID</th>
            <th>Patient & Phone</th>
            <th>Emergency Category</th>
            <th>GPS Location</th>
            <th>Status</th>
            <th>Submitted</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((req) => {
            const badge = STATUS_BADGE_META[req.status] || { label: req.status, tone: 'grey' };
            const isUrgent = ['submitted', 'admin_notified'].includes(req.status);
            const isSelected = selectedId && String(selectedId) === String(req._id);
            const isClosed = ['resolved', 'cancelled'].includes(req.status);

            return (
              <tr
                key={req._id}
                className={`${isUrgent ? 'is-urgent-row' : ''} ${isSelected ? 'is-selected-row' : ''}`}
                onClick={() => onSelect(req)}
              >
                <td>
                  <div className="adm-sos-id-cell">
                    {isUrgent && <AlertTriangle size={14} className="adm-urgent-icon" />}
                    <code>{req.emergencyId}</code>
                  </div>
                </td>
                <td>
                  <div className="adm-patient-cell">
                    <strong>{req.patientDetails?.name || 'Patient'}</strong>
                    {req.callbackNumber || req.patientDetails?.phone ? (
                      <a
                        href={`tel:${req.callbackNumber || req.patientDetails?.phone}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <PhoneCall size={12} /> {req.callbackNumber || req.patientDetails?.phone}
                      </a>
                    ) : (
                      <span>No phone</span>
                    )}
                  </div>
                </td>
                <td>
                  <span className="adm-category-pill">{req.emergencyLabel || req.emergencyType}</span>
                </td>
                <td>
                  <div className="adm-location-cell">
                    <MapPin size={13} />
                    <span>{req.location?.address || 'Coordinates captured'}</span>
                  </div>
                </td>
                <td>
                  <span className={`sos-status-chip tone-${badge.tone}`}>{badge.label}</span>
                </td>
                <td className="adm-time-cell">
                  {new Date(req.createdAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="adm-row-actions">
                    <button
                      type="button"
                      className="adm-action-btn"
                      onClick={() => onSelect(req)}
                      title="Open Case Drawer"
                    >
                      <Eye size={14} />
                      <span>Manage</span>
                    </button>

                    {isUrgent && (
                      <button
                        type="button"
                        className="adm-action-btn is-ack"
                        onClick={() => onQuickAcknowledge(req._id)}
                      >
                        <CheckCircle2 size={14} />
                        <span>Ack</span>
                      </button>
                    )}

                    {!isClosed && (
                      <button
                        type="button"
                        className="adm-action-btn is-amb"
                        onClick={() => onOpenAssignAmbulance(req)}
                      >
                        <Ambulance size={14} />
                        <span>Dispatch</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
