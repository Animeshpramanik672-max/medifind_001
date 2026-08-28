import React from 'react';
import { CheckCircle2, Clock, BedDouble, ShieldAlert, Edit3, UserCheck } from 'lucide-react';

const RecentActivity = ({ activities = [] }) => {
  const defaultActivities = [
    { icon: BedDouble, color: '#0284c7', title: 'Bed Capacity Sync', desc: 'Available beds updated via live dashboard', time: '10 mins ago' },
    { icon: ShieldAlert, color: '#10b981', title: '24/7 Emergency Dispatch Verified', desc: 'Emergency readiness heartbeat confirmed', time: '1 hour ago' },
    { icon: Edit3, color: '#8b5cf6', title: 'Profile & NABH Data Refreshed', desc: 'License credentials reviewed and active', time: '3 hours ago' },
    { icon: UserCheck, color: '#f59e0b', title: 'Clinical Staff Attendance Synced', desc: '14 Specialists on active clinical duty', time: 'Today' },
  ];

  const items = activities.length > 0 ? activities : defaultActivities;

  return (
    <div className="hosp-panel-card">
      <div className="hosp-panel-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div className="hosp-panel-icon-box blue">
            <Clock size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0 }}>Recent Hospital Operations Activity</h3>
            <p style={{ margin: 0 }}>Chronological log of capacity adjustments and administrative actions.</p>
          </div>
        </div>
      </div>

      <div className="hosp-activity-timeline">
        {items.map((act, index) => {
          const Icon = act.icon || CheckCircle2;
          return (
            <div key={index} className="hosp-activity-row">
              <div
                className="hosp-activity-icon"
                style={{ background: `${act.color || '#0284c7'}15`, color: act.color || '#0284c7' }}
              >
                <Icon size={16} />
              </div>
              <div className="hosp-activity-info">
                <strong>{act.title}</strong>
                <p>{act.desc}</p>
                <span className="hosp-activity-time">{act.time}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RecentActivity;
