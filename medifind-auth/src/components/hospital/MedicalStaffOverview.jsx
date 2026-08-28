import React from 'react';
import { Stethoscope, UserCheck, Award, Users } from 'lucide-react';

const MedicalStaffOverview = ({ doctorCount = 14, specialties = [] }) => {
  const staffCategories = [
    { label: 'Consultant Doctors', count: doctorCount, icon: Stethoscope, color: '#0284c7' },
    { label: 'Registered Nurses', count: Math.round(doctorCount * 2.5), icon: UserCheck, color: '#10b981' },
    { label: 'Medical Specialists', count: Math.max(4, specialties.length || 6), icon: Award, color: '#8b5cf6' },
    { label: 'Paramedical Staff', count: Math.round(doctorCount * 1.8), icon: Users, color: '#f59e0b' },
  ];

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Stethoscope size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Medical Staff & Clinical Workforce</h3>
            <p style={{ margin: 0 }}>Active roster of healthcare practitioners, nurses, and technicians.</p>
          </div>
        </div>
      </div>

      <div className="staff-metrics-grid">
        {staffCategories.map((cat, idx) => {
          const Icon = cat.icon;
          return (
            <div key={idx} className="staff-metric-card">
              <div
                className="staff-icon-wrap"
                style={{ background: `${cat.color}15`, color: cat.color }}
              >
                <Icon size={22} />
              </div>
              <div>
                <span className="staff-metric-count">{cat.count}</span>
                <span className="staff-metric-label">{cat.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {specialties.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <h5 style={{ margin: '0 0 8px', fontSize: '0.8125rem', color: 'var(--hosp-text-muted)' }}>
            Specialty Departments:
          </h5>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {specialties.map((spec, index) => (
              <span key={index} className="hosp-specialty-badge">
                ✨ {spec}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MedicalStaffOverview;
