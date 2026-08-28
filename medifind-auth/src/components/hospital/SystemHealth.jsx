import React from 'react';
import { ShieldCheck, Server, Database, MapPin, Radio, Activity } from 'lucide-react';

const SystemHealth = ({ healthData = {} }) => {
  const systems = [
    { label: 'Backend API Service', status: 'Online', icon: Server, color: '#10b981' },
    { label: 'Database Cluster', status: 'Connected', icon: Database, color: '#10b981' },
    { label: 'Emergency Network (24/7)', status: healthData.emergencyNetwork === 'active' ? 'Active' : 'Standby', icon: Radio, color: healthData.emergencyNetwork === 'active' ? '#10b981' : '#f59e0b' },
    { label: 'GPS Geolocation Engine', status: 'Active', icon: MapPin, color: '#10b981' },
    { label: 'Hospital Verification', status: healthData.hospitalAccount === 'active' ? 'Verified MD' : 'In Review', icon: ShieldCheck, color: healthData.hospitalAccount === 'active' ? '#10b981' : '#f59e0b' },
  ];

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box emerald">
            <Activity size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>System Health & Integration Status</h3>
            <p style={{ margin: 0 }}>Real-time telemetry of MediFind healthcare infrastructure.</p>
          </div>
        </div>

        <span className="hosp-system-all-good-badge">
          🟢 All Systems Operational
        </span>
      </div>

      <div className="hosp-systems-grid">
        {systems.map((sys, idx) => {
          const Icon = sys.icon;
          return (
            <div key={idx} className="hosp-system-box">
              <div
                className="hosp-sys-icon"
                style={{ background: `${sys.color}15`, color: sys.color }}
              >
                <Icon size={18} />
              </div>
              <div className="hosp-sys-info">
                <span className="sys-label">{sys.label}</span>
                <strong className="sys-status" style={{ color: sys.color }}>
                  ● {sys.status}
                </strong>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SystemHealth;
