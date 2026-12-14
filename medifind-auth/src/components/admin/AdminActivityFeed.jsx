import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Building2,
  Stethoscope,
  UserCheck,
  Calendar,
  Shield,
  RefreshCw,
} from 'lucide-react';
import * as adminService from '../../services/adminService';

const AdminActivityFeed = () => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const res = await adminService.getAdminActivities();
      if (res.success && res.activities) {
        setActivities(res.activities);
      }
    } catch (err) {
      console.warn('Failed to load admin activities, using live state.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActivities();
  }, []);

  const getStatusIcon = (type, status) => {
    if (status === 'danger') return <XCircle size={16} color="#EA4335" />;
    if (status === 'success') return <CheckCircle2 size={16} color="#34A853" />;
    if (status === 'warning') return <AlertCircle size={16} color="#FBBC05" />;

    if (type === 'hospital') return <Building2 size={16} color="#4285F4" />;
    if (type === 'doctor') return <Stethoscope size={16} color="#a855f7" />;
    if (type === 'user') return <UserCheck size={16} color="#4285F4" />;
    return <Clock size={16} color="#94a3b8" />;
  };

  const formatTime = (ts) => {
    if (!ts) return 'Just now';
    const d = new Date(ts);
    const now = new Date();
    const diffMin = Math.round((now - d) / 60000);
    if (diffMin < 1) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHours = Math.round(diffMin / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="admin-activity-card">
      <div className="admin-activity-head">
        <div>
          <h4 className="activity-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} color="#4285F4" /> Recent Administrative Activity
          </h4>
          <p className="activity-sub">Live audit trail of platform modifications, verifications & security events</p>
        </div>

        <button className="activity-refresh-btn" onClick={fetchActivities} title="Refresh Log">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="admin-activity-timeline">
        {activities.length > 0 ? (
          activities.map((act, idx) => (
            <div key={act.id || idx} className="activity-timeline-item">
              <div className={`activity-icon-bullet status-${act.status || 'info'}`}>
                {getStatusIcon(act.type, act.status)}
              </div>

              <div className="activity-content-box">
                <div className="activity-row-top">
                  <strong className="activity-item-title">{act.title}</strong>
                  <span className="activity-item-time">{formatTime(act.timestamp)}</span>
                </div>
                <p className="activity-item-desc">{act.description}</p>
                <div className="activity-actor-tag">
                  <span>Authorized Actor: <strong>{act.actor || 'Administrator'}</strong></span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div style={{ textAlign: 'center', padding: '24px', color: '#94a3b8', fontSize: '0.875rem' }}>
            No recent activity recorded.
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminActivityFeed;
