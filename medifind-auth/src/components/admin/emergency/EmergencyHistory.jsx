import React from 'react';
import { Search, History, Eye } from 'lucide-react';
import { STATUS_BADGE_META, EMERGENCY_CATEGORIES } from '../../../services/sosService';

export default function EmergencyHistory({
  requests = [],
  filters,
  onFilterChange,
  onInspect,
}) {
  return (
    <section className="adm-sos-panel">
      <div className="adm-panel-head">
        <div className="adm-head-title">
          <History size={18} />
          <h3>Emergency Request History & Search</h3>
        </div>

        <div className="adm-history-filters">
          <div className="adm-search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search SOS ID, patient, phone, address..."
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value })}
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => onFilterChange({ status: e.target.value })}
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted</option>
            <option value="admin_notified">Admin Notified</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="hospital_contacted">Hospital Contacted</option>
            <option value="ambulance_assigned">Ambulance Assigned</option>
            <option value="ambulance_dispatched">Ambulance Dispatched</option>
            <option value="approaching">Approaching</option>
            <option value="patient_reached">Patient Reached</option>
            <option value="resolved">Resolved</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={filters.emergencyType}
            onChange={(e) => onFilterChange({ emergencyType: e.target.value })}
          >
            <option value="all">All Categories</option>
            {EMERGENCY_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <label className="adm-testmode-toggle">
            <input
              type="checkbox"
              checked={filters.includeTestMode}
              onChange={(e) => onFilterChange({ includeTestMode: e.target.checked })}
            />
            <span>Show Test Records</span>
          </label>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="adm-sos-empty">
          <span>No matching emergency history records found.</span>
        </div>
      ) : (
        <div className="adm-sos-table-wrap">
          <table className="adm-sos-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Patient</th>
                <th>Date & Time</th>
                <th>Category</th>
                <th>Hospital / Ambulance</th>
                <th>Final Status</th>
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((req) => {
                const badge = STATUS_BADGE_META[req.status] || {
                  label: req.status,
                  tone: 'grey',
                };
                return (
                  <tr key={req._id} onClick={() => onInspect(req)}>
                    <td>
                      <code>{req.emergencyId}</code>
                      {req.isTestMode && <span className="adm-test-pill">TEST</span>}
                    </td>
                    <td>
                      <strong>{req.patientDetails?.name}</strong>
                      <div className="adm-sub-text">
                        {req.callbackNumber || req.patientDetails?.phone || 'N/A'}
                      </div>
                    </td>
                    <td>{new Date(req.createdAt).toLocaleString()}</td>
                    <td>{req.emergencyLabel}</td>
                    <td>
                      <div className="adm-sub-text">
                        {req.assignedHospital?.name || 'No hospital linked'}
                      </div>
                      <div className="adm-sub-text">
                        {req.assignedAmbulance?.vehicleNumber || 'No unit assigned'}
                      </div>
                    </td>
                    <td>
                      <span className={`sos-status-chip tone-${badge.tone}`}>{badge.label}</span>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="adm-action-btn"
                        onClick={() => onInspect(req)}
                      >
                        <Eye size={14} /> Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
