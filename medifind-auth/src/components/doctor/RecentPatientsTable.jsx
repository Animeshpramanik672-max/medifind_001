import React, { useState } from 'react';
import { Search, Eye, Phone, Mail, ArrowRight, ShieldCheck } from 'lucide-react';

const RecentPatientsTable = ({
  patients = [],
  onViewPatient,
  onViewAll,
}) => {
  const [search, setSearch] = useState('');

  const filtered = patients.filter(p =>
    (p.name && p.name.toLowerCase().includes(search.toLowerCase())) ||
    (p.email && p.email.toLowerCase().includes(search.toLowerCase())) ||
    (p.bloodGroup && p.bloodGroup.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3>Recent Patient Profiles</h3>
          <p>Verified patient directory with medical details and appointment records.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <div className="table-search-input-wrap">
            <Search size={15} color="#94a3b8" />
            <input
              type="text"
              placeholder="Search patients by name, email, or blood group..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="doctor-view-all-link" onClick={onViewAll}>
            View All ({patients.length}) <ArrowRight size={13} />
          </button>
        </div>
      </div>

      <div className="doctor-table-responsive">
        <table>
          <thead>
            <tr>
              <th>Patient Name</th>
              <th>Contact Details</th>
              <th>Blood Group</th>
              <th>Account Status</th>
              <th>Registered</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 6).map((patient) => (
              <tr key={patient._id} className="patient-table-row">
                <td>
                  <div className="patient-table-user">
                    <img
                      src={patient.profilePhoto || `https://ui-avatars.com/api/?name=${encodeURIComponent(patient.name || 'Patient')}&background=0284c7&color=fff`}
                      alt={patient.name || 'Patient'}
                      className="patient-table-avatar"
                      onClick={() => onViewPatient(patient)}
                    />
                    <div>
                      <strong
                        className="patient-name-link"
                        onClick={() => onViewPatient(patient)}
                      >
                        {patient.name}
                      </strong>
                      {patient.gender && (
                        <small className="patient-gender-tag">{patient.gender}</small>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <div className="patient-contact-cell">
                    <span className="contact-item"><Mail size={12} /> {patient.email}</span>
                    {patient.phone && (
                      <span className="contact-item"><Phone size={12} /> {patient.phone}</span>
                    )}
                  </div>
                </td>
                <td>
                  {patient.bloodGroup ? (
                    <span className="blood-badge">🩸 {patient.bloodGroup}</span>
                  ) : (
                    <span className="blood-badge-empty">Not set</span>
                  )}
                </td>
                <td>
                  <span className={`status-pill ${patient.isAccountVerified ? 'pill-confirmed' : 'pill-pending'}`}>
                    {patient.isAccountVerified ? '✓ Verified' : '⚠️ Unverified'}
                  </span>
                </td>
                <td style={{ color: '#64748b', fontSize: '0.8rem' }}>
                  {patient.createdAt ? new Date(patient.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                </td>
                <td>
                  <button
                    className="btn-inspect-patient"
                    onClick={() => onViewPatient(patient)}
                    title="View Patient Medical Profile"
                  >
                    <Eye size={13} /> Medical Profile
                  </button>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '36px', color: '#94a3b8' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>👥</div>
                  <p style={{ margin: 0, fontWeight: 600 }}>No patient records matching "{search}".</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default RecentPatientsTable;
