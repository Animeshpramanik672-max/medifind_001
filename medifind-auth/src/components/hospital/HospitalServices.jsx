import React from 'react';
import {
  Activity, ShieldAlert, HeartPulse, Truck, Pill,
  FlaskConical, Scissors, Droplets, ScanLine
} from 'lucide-react';

const HospitalServices = ({ activeServices = [] }) => {
  const allServices = [
    { id: 'emergency', name: '24/7 Emergency & Trauma', icon: ShieldAlert, color: '#ef4444', desc: 'Critical triage & resuscitation' },
    { id: 'icu', name: 'ICU & Critical Care', icon: HeartPulse, color: '#f59e0b', desc: 'Ventilators & vital monitoring' },
    { id: 'opd', name: 'Outpatient Department (OPD)', icon: Activity, color: '#0284c7', desc: 'Specialist consultation chambers' },
    { id: 'ambulance', name: 'ALS/BLS Ambulance Service', icon: Truck, color: '#10b981', desc: '24/7 GPS tracked mobile response' },
    { id: 'pharmacy', name: '24/7 In-house Pharmacy', icon: Pill, color: '#8b5cf6', desc: 'Emergency medicines & consumables' },
    { id: 'lab', name: 'Diagnostic Pathology Lab', icon: FlaskConical, color: '#ec4899', desc: 'Automated blood & tissue analytics' },
    { id: 'surgery', name: 'Modular Operation Theatres', icon: Scissors, color: '#0ea5e9', desc: 'Laparoscopic & open surgery units' },
    { id: 'bloodbank', name: 'Licensed Blood Bank', icon: Droplets, color: '#e11d48', desc: 'PRBC, FFP, Platelets inventory' },
    { id: 'radiology', name: 'Advanced Radiology & MRI', icon: ScanLine, color: '#6366f1', desc: 'CT, Digital X-Ray & Ultrasound' },
  ];

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Activity size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Clinical Departments & Hospital Services</h3>
            <p style={{ margin: 0 }}>Active medical infrastructure and specialized service wings.</p>
          </div>
        </div>
      </div>

      <div className="hosp-services-grid">
        {allServices.map((srv) => {
          const Icon = srv.icon;
          return (
            <div key={srv.id} className="hosp-service-card">
              <div
                className="service-icon-box"
                style={{ background: `${srv.color}15`, color: srv.color }}
              >
                <Icon size={22} />
              </div>
              <div className="service-content">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ margin: 0, fontSize: '0.875rem' }}>{srv.name}</h4>
                  <span className="service-status-dot" style={{ background: '#10b981' }} title="Active Service" />
                </div>
                <p style={{ margin: '3px 0 0', fontSize: '0.75rem', color: 'var(--hosp-text-muted)' }}>
                  {srv.desc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HospitalServices;
