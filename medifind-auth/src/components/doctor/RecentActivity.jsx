import React from 'react';
import { CheckCircle2, Clock, XCircle, Calendar, UserPlus, FileCheck } from 'lucide-react';

const RecentActivity = ({ activities = [] }) => {
  const getIcon = (type) => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={16} color="#10b981" />;
      case 'danger':
        return <XCircle size={16} color="#ef4444" />;
      case 'pending':
        return <Clock size={16} color="#f59e0b" />;
      default:
        return <Calendar size={16} color="#0284c7" />;
    }
  };

  const formatTime = (ts) => {
    if (!ts) return 'Recently';
    const date = new Date(ts);
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) + ', ' +
      date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  };

  return (
    <div className="doctor-panel-card">
      <div className="doctor-panel-header">
        <div>
          <h3>Recent Clinical Activity</h3>
          <p>Real-time log of consultation bookings, approvals, and schedule events.</p>
        </div>
      </div>

      <div className="doctor-activity-body">
        {activities.length === 0 ? (
          <div className="doctor-empty-state">
            <div className="empty-icon">📜</div>
            <h4>No Recent Activity</h4>
            <p>Recent events and booking logs will be displayed here.</p>
          </div>
        ) : (
          <div className="doctor-activity-timeline">
            {activities.slice(0, 6).map((act, index) => (
              <div key={act.id || index} className="doctor-activity-item">
                <div className="activity-icon-col">
                  <div className={`activity-icon-badge ${act.type || 'info'}`}>
                    {getIcon(act.type)}
                  </div>
                  {index < activities.length - 1 && <div className="activity-connector" />}
                </div>

                <div className="activity-content-col">
                  <div className="activity-main-text">
                    <strong>{act.action}</strong>
                    {act.patientName && (
                      <span className="activity-patient"> • {act.patientName}</span>
                    )}
                  </div>
                  <div className="activity-meta">
                    {act.timeSlot && <span>🕒 {act.timeSlot}</span>}
                    {act.date && <span>📅 {act.date}</span>}
                    <span className="activity-timestamp">{formatTime(act.timestamp)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentActivity;
