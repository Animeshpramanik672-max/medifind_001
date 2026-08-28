import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  FileText,
  AlertTriangle,
  Building2,
  Stethoscope,
  ExternalLink,
  ShieldCheck,
  MapPin,
  Mail,
  Phone,
  MessageSquare,
  Search,
} from 'lucide-react';
import Button from '../common/Button';
import ConfirmModal from './ConfirmModal';

const VerificationQueue = ({
  type = 'hospital', // 'hospital' | 'doctor'
  items = [],
  onApprove,
  onReject,
  onRequestInfo,
  onViewDetails,
  loadingId = null,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('pending'); // all | pending | approved | rejected
  const [rejectingItem, setRejectingItem] = useState(null);
  const [viewingDocUrl, setViewingDocUrl] = useState(null);

  const isHospital = type === 'hospital';

  const filteredItems = items.filter((item) => {
    const name = (isHospital ? item.hospitalName || item.name : item.name) || '';
    const email = item.email || '';
    const regNo = (isHospital ? item.registrationNumber : item.medicalRegistrationNumber) || '';

    const matchesSearch =
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      regNo.toLowerCase().includes(searchTerm.toLowerCase());

    const status = item.verificationStatus || 'pending';
    const matchesFilter = filterStatus === 'all' ? true : status === filterStatus;

    return matchesSearch && matchesFilter;
  });

  const handleConfirmReject = (reason) => {
    if (rejectingItem && onReject) {
      onReject(rejectingItem._id, reason);
      setRejectingItem(null);
    }
  };

  return (
    <div className="admin-queue-card">
      {/* Queue Toolbar */}
      <div className="queue-toolbar">
        <div className="queue-search-box">
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder={isHospital ? 'Search hospitals by name, city, reg ID...' : 'Search doctors by name, license, specialty...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="admin-filter-pills">
          {[
            { id: 'pending', label: 'Pending Review' },
            { id: 'approved', label: 'Approved' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'all', label: 'All Applications' },
          ].map((pill) => (
            <button
              key={pill.id}
              className={`filter-pill-btn ${filterStatus === pill.id ? 'active' : ''}`}
              onClick={() => setFilterStatus(pill.id)}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Queue Table */}
      <div className="queue-table-wrap">
        <table className="admin-queue-table">
          <thead>
            <tr>
              <th>{isHospital ? 'Hospital Facility' : 'Doctor Details'}</th>
              <th>{isHospital ? 'Classification' : 'Specialization'}</th>
              <th>Registration & License ID</th>
              <th>Location</th>
              <th>Submitted Date</th>
              <th>Verification Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => {
                const id = item._id;
                const name = isHospital ? item.hospitalName || item.name : `Dr. ${item.name}`;
                const email = item.email || 'N/A';
                const regNumber = isHospital ? item.registrationNumber : item.medicalRegistrationNumber;
                const licenseNumber = isHospital ? item.licenseNumber : item.licenseNumber;
                const loc = isHospital
                  ? `${item.address?.city || item.city || ''} ${item.address?.state || item.state || ''}`
                  : `${item.hospitalName || item.city || 'India'}`;
                const docFile = isHospital
                  ? item.verificationDocument
                  : item.licenseDocument || (item.documents && item.documents[0]);
                const status = item.verificationStatus || 'pending';
                const isItemLoading = loadingId === id;

                return (
                  <tr key={id} className={`queue-row row-status-${status}`}>
                    {/* Facility / Doctor profile column */}
                    <td>
                      <div className="queue-profile-cell">
                        {isHospital ? (
                          item.logo || item.image ? (
                            <img src={item.logo || item.image} alt={name} className="queue-thumb-img" />
                          ) : (
                            <div className="queue-thumb-fallback hosp">
                              <Building2 size={16} />
                            </div>
                          )
                        ) : item.profilePhoto ? (
                          <img src={item.profilePhoto} alt={name} className="queue-thumb-img doc" />
                        ) : (
                          <div className="queue-thumb-fallback doc">
                            <Stethoscope size={16} />
                          </div>
                        )}

                        <div>
                          <strong className="queue-name">{name}</strong>
                          <span className="queue-email">{email}</span>
                        </div>
                      </div>
                    </td>

                    {/* Classification / Specialty */}
                    <td>
                      <span className="queue-type-badge">
                        {isHospital ? item.hospitalType || 'General Hospital' : item.specialization || 'General Physician'}
                      </span>
                    </td>

                    {/* License Details */}
                    <td>
                      <div className="queue-license-cell">
                        <code>{regNumber || licenseNumber || 'Pending Docs'}</code>
                        {docFile && (
                          <button
                            type="button"
                            className="queue-view-doc-link"
                            onClick={() => setViewingDocUrl(docFile)}
                            title="Preview official uploaded credentials"
                          >
                            <FileText size={12} /> View Certificate
                          </button>
                        )}
                      </div>
                    </td>

                    {/* Location */}
                    <td>
                      <span className="queue-loc-text">
                        <MapPin size={12} /> {loc.trim() || 'Not specified'}
                      </span>
                    </td>

                    {/* Submission Date */}
                    <td>
                      <span className="queue-date-text">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                    </td>

                    {/* Status Badge */}
                    <td>
                      {status === 'approved' ? (
                        <span className="queue-badge badge-approved">
                          <CheckCircle2 size={12} /> Verified & Active
                        </span>
                      ) : status === 'rejected' ? (
                        <span className="queue-badge badge-rejected">
                          <XCircle size={12} /> Rejected
                        </span>
                      ) : (
                        <span className="queue-badge badge-pending">
                          <Clock size={12} /> Pending Review
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td style={{ textAlign: 'right' }}>
                      <div className="queue-actions-cell">
                        {/* Details Modal Trigger */}
                        {onViewDetails && (
                          <button
                            type="button"
                            className="queue-action-btn btn-view"
                            onClick={() => onViewDetails(item)}
                            title="View Full Profile Details"
                          >
                            <Eye size={14} />
                          </button>
                        )}

                        {/* Document Trigger */}
                        {docFile && (
                          <button
                            type="button"
                            className="queue-action-btn btn-doc"
                            onClick={() => setViewingDocUrl(docFile)}
                            title="Inspect Uploaded License"
                          >
                            <FileText size={14} />
                          </button>
                        )}

                        {/* Quick Approve (Only if not approved) */}
                        {status !== 'approved' && (
                          <Button
                            size="sm"
                            variant="primary"
                            loading={isItemLoading}
                            onClick={() => onApprove(id)}
                            style={{
                              background: 'linear-gradient(135deg, #059669, #10b981)',
                              padding: '5px 10px',
                              fontSize: '0.75rem',
                            }}
                          >
                            <CheckCircle2 size={13} /> Approve
                          </Button>
                        )}

                        {/* Quick Reject (Only if not rejected) */}
                        {status !== 'rejected' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setRejectingItem(item)}
                            style={{
                              color: '#ef4444',
                              borderColor: '#ef444455',
                              padding: '5px 10px',
                              fontSize: '0.75rem',
                            }}
                          >
                            <XCircle size={13} /> Reject
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                  No {isHospital ? 'hospitals' : 'doctors'} found matching this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Confirmation Modal for Rejection */}
      <ConfirmModal
        isOpen={Boolean(rejectingItem)}
        title={`Reject ${isHospital ? 'Hospital Accreditation' : 'Doctor Credentials'}`}
        description={`Are you sure you want to reject the application for "${rejectingItem?.hospitalName || rejectingItem?.name}"? Please provide a clear feedback note for the applicant.`}
        confirmText="Confirm Rejection"
        type="danger"
        requireReason={true}
        reasonPlaceholder="e.g. Incomplete government registration license or expired credentials..."
        onConfirm={handleConfirmReject}
        onClose={() => setRejectingItem(null)}
      />

      {/* Document Viewer Modal */}
      {viewingDocUrl && (
        <div className="admin-modal-overlay" onClick={() => setViewingDocUrl(null)}>
          <div className="admin-doc-modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="admin-doc-modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} color="#10b981" />
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Credential Document Inspection</h4>
              </div>
              <button className="admin-modal-close" onClick={() => setViewingDocUrl(null)}>×</button>
            </div>

            <div className="admin-doc-modal-body">
              {viewingDocUrl.endsWith('.pdf') ? (
                <iframe src={viewingDocUrl} title="License Document" style={{ width: '100%', height: '520px', border: 'none', borderRadius: '8px' }} />
              ) : (
                <img src={viewingDocUrl} alt="License Certificate" style={{ maxWidth: '100%', maxHeight: '520px', objectFit: 'contain', margin: '0 auto', display: 'block', borderRadius: '8px' }} />
              )}
            </div>

            <div className="admin-doc-modal-foot">
              <a href={viewingDocUrl} target="_blank" rel="noreferrer" className="btn-open-doc-external">
                <ExternalLink size={14} /> Open in New Tab
              </a>
              <Button variant="outline" onClick={() => setViewingDocUrl(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerificationQueue;
