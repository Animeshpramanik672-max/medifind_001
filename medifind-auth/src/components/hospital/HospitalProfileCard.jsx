import React from 'react';
import { Building2, Phone, Mail, MapPin, Globe, FileText, Edit3, ShieldCheck, CheckCircle2 } from 'lucide-react';

const HospitalProfileCard = ({ hospitalData, onEditProfile }) => {
  // Calculate completion percentage
  const fields = [
    hospitalData?.hospitalName,
    hospitalData?.phone,
    hospitalData?.email,
    hospitalData?.address?.city,
    hospitalData?.address?.fullAddress,
    hospitalData?.numberOfBeds,
    hospitalData?.numberOfDoctors,
    hospitalData?.image || hospitalData?.logo,
    hospitalData?.location?.coordinates?.length === 2,
    (hospitalData?.services || []).length > 0,
  ];
  const filled = fields.filter(Boolean).length;
  const completionScore = Math.round((filled / fields.length) * 100);

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Building2 size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Hospital Identity & Profile Summary</h3>
            <p style={{ margin: 0 }}>Verified facility data, legal credentials, and patient discovery information.</p>
          </div>
        </div>

        <button className="hosp-hero-btn primary" onClick={onEditProfile} style={{ padding: '7px 14px', fontSize: '0.8rem' }}>
          <Edit3 size={14} /> Edit Hospital Details
        </button>
      </div>

      {/* Completion Bar */}
      <div className="hosp-profile-completion-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <span style={{ fontSize: '0.8125rem', fontWeight: 700 }}>Profile Completeness Score</span>
          <strong style={{ color: completionScore >= 80 ? '#10b981' : '#f59e0b' }}>{completionScore}% Completed</strong>
        </div>
        <div className="completion-bar-track">
          <div
            className="completion-bar-fill"
            style={{ width: `${completionScore}%`, background: completionScore >= 80 ? '#10b981' : '#f59e0b' }}
          />
        </div>
      </div>

      <div className="hosp-profile-sections-grid">
        {/* Section 1: Basic Info */}
        <div className="profile-info-group">
          <h5 className="info-group-title">Basic Information</h5>
          <div className="info-group-items">
            <div className="info-row">
              <span>Facility Name:</span>
              <strong>{hospitalData?.hospitalName || '—'}</strong>
            </div>
            <div className="info-row">
              <span>Facility Type:</span>
              <strong>{hospitalData?.hospitalType || 'General Hospital'}</strong>
            </div>
            <div className="info-row">
              <span>Registration No:</span>
              <strong>{hospitalData?.registrationNumber || 'Pending'}</strong>
            </div>
            <div className="info-row">
              <span>Account Status:</span>
              <strong style={{ color: hospitalData?.isApproved ? '#10b981' : '#f59e0b' }}>
                {hospitalData?.isApproved ? '✓ Verified & Active' : '⏳ Under Review'}
              </strong>
            </div>
          </div>
        </div>

        {/* Section 2: Contact & Helpline */}
        <div className="profile-info-group">
          <h5 className="info-group-title">Contact & Helpline</h5>
          <div className="info-group-items">
            <div className="info-row">
              <span>Official Email:</span>
              <strong>{hospitalData?.email || '—'}</strong>
            </div>
            <div className="info-row">
              <span>Helpline / Phone:</span>
              <strong>{hospitalData?.phone || '—'}</strong>
            </div>
            <div className="info-row">
              <span>24/7 Emergency:</span>
              <strong style={{ color: hospitalData?.emergencyService ? '#10b981' : '#94a3b8' }}>
                {hospitalData?.emergencyService ? 'Active 24/7' : 'Standby'}
              </strong>
            </div>
          </div>
        </div>

        {/* Section 3: Location Details */}
        <div className="profile-info-group">
          <h5 className="info-group-title">Location & Geolocation</h5>
          <div className="info-group-items">
            <div className="info-row">
              <span>Full Address:</span>
              <strong>{hospitalData?.address?.fullAddress || '—'}</strong>
            </div>
            <div className="info-row">
              <span>City / State:</span>
              <strong>{hospitalData?.address?.city || '—'}, {hospitalData?.address?.state || '—'}</strong>
            </div>
            <div className="info-row">
              <span>Pincode:</span>
              <strong>{hospitalData?.address?.pinCode || '—'}</strong>
            </div>
            <div className="info-row">
              <span>GPS Coordinates:</span>
              <strong>
                {hospitalData?.location?.coordinates
                  ? `${hospitalData.location.coordinates[1]?.toFixed(4)}, ${hospitalData.location.coordinates[0]?.toFixed(4)}`
                  : 'Coordinates not set'}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalProfileCard;
