import React from 'react';
import { Clock, UserPlus, LogOut, ShieldAlert, CheckCircle2 } from 'lucide-react';

const TodayOperations = ({ operations = [] }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'admission':
        return <UserPlus size={16} color="#10b981" />;
      case 'discharge':
        return <LogOut size={16} color="#0ea5e9" />;
      case 'emergency':
        return <ShieldAlert size={16} color="#ef4444" />;
      default:
        return <CheckCircle2 size={16} color="#0284c7" />;
    }
  };

  const defaultOps = [
    { time: '08:30 AM', title: 'Morning Triage & OPD Check-in', type: 'opd', count: '24 Patients' },
    { time: '10:15 AM', title: 'Inpatient Ward Bed Allocation', type: 'admission', count: '4 Beds Allotted' },
    { time: '11:45 AM', title: 'Emergency Trauma Registration', type: 'emergency', count: '2 Critical Cases' },
    { time: '01:30 PM', title: 'Scheduled Patient Discharge', type: 'discharge', count: '6 Patients' },
    { time: '03:00 PM', title: 'ICU Shift Handover & Bed Sync', type: 'opd', count: '100% Synced' },
  ];

  const items = operations.length > 0 ? operations : defaultOps;

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Clock size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Today's Hospital Operations</h3>
            <p style={{ margin: 0 }}>Chronological timeline of daily admissions, discharges, and triage.</p>
          </div>
        </div>
      </div>

      <div className="hosp-timeline-list">
        {items.map((op, idx) => (
          <div key={idx} className="hosp-timeline-item">
            <div className="hosp-timeline-marker">
              <div className={`hosp-timeline-dot type-${op.type || 'opd'}`}>
                {getIcon(op.type)}
              </div>
              {idx < items.length - 1 && <div className="hosp-timeline-line" />}
            </div>

            <div className="hosp-timeline-content">
              <div className="hosp-timeline-head">
                <span className="hosp-timeline-time">{op.time}</span>
                <span className="hosp-timeline-count-badge">{op.count}</span>
              </div>
              <strong className="hosp-timeline-title">{op.title}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TodayOperations;
