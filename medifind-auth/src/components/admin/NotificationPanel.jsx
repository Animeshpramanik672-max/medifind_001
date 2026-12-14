import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, Stethoscope, Building2, Calendar, ShieldAlert, CheckCircle2, X } from 'lucide-react';

const defaultNotifications = [
  {
    id: 1,
    type: 'hospital',
    title: 'Hospital Verification Request',
    message: 'Apollo Super Specialty Hospital submitted accreditation papers for review.',
    time: '5 mins ago',
    unread: true,
    icon: Building2,
    color: '#4285F4',
  },
  {
    id: 2,
    type: 'doctor',
    title: 'New Doctor Registration',
    message: 'Dr. Sarah Jenkins (Cardiology) completed license profile.',
    time: '24 mins ago',
    unread: true,
    icon: Stethoscope,
    color: '#a855f7',
  },
  {
    id: 3,
    type: 'appointment',
    title: 'Emergency Bed Allocation',
    message: 'City Trauma Center allocated 4 ICU beds for inbound critical transfer.',
    time: '1 hour ago',
    unread: true,
    icon: Calendar,
    color: '#34A853',
  },
  {
    id: 4,
    type: 'security',
    title: 'Super Admin Login',
    message: 'Super Administrator medifind801638@gmail.com logged into console.',
    time: '2 hours ago',
    unread: false,
    icon: ShieldAlert,
    color: '#FBBC05',
  },
];

const NotificationPanel = ({ onNavigateTab }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState(defaultNotifications);
  const panelRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const handleNotificationClick = (item) => {
    markAsRead(item.id);
    setIsOpen(false);
    if (onNavigateTab) {
      if (item.type === 'hospital') onNavigateTab('hospital-verifications');
      else if (item.type === 'doctor') onNavigateTab('doctor-verifications');
      else if (item.type === 'appointment') onNavigateTab('appointments');
      else if (item.type === 'security') onNavigateTab('security');
    }
  };

  return (
    <div className="admin-notif-wrapper" ref={panelRef}>
      {/* Bell Trigger Button */}
      <button
        className="admin-notif-btn"
        onClick={() => setIsOpen(!isOpen)}
        title="Notifications"
        aria-label="Open notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="admin-notif-badge">{unreadCount}</span>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="admin-notif-dropdown">
          <div className="admin-notif-header">
            <div>
              <h4 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700, color: 'var(--admin-text-primary)' }}>Notifications</h4>
              <span style={{ fontSize: '0.75rem', color: 'var(--admin-text-muted)' }}>
                {unreadCount} unread system update{unreadCount === 1 ? '' : 's'}
              </span>
            </div>

            {unreadCount > 0 && (
              <button className="notif-mark-all" onClick={markAllAsRead}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="admin-notif-list">
            {notifications.length > 0 ? (
              notifications.map((item) => {
                const IconComponent = item.icon;
                return (
                  <div
                    key={item.id}
                    className={`notif-item ${item.unread ? 'notif-unread' : ''}`}
                    onClick={() => handleNotificationClick(item)}
                  >
                    <div
                      className="notif-icon-circle"
                      style={{ background: `${item.color}1a`, color: item.color }}
                    >
                      <IconComponent size={16} />
                    </div>

                    <div className="notif-body">
                      <div className="notif-title-row">
                        <strong className="notif-title">{item.title}</strong>
                        <span className="notif-time">{item.time}</span>
                      </div>
                      <p className="notif-message">{item.message}</p>
                    </div>

                    {item.unread && <span className="notif-unread-dot" />}
                  </div>
                );
              })
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--admin-text-muted)', fontSize: '0.8125rem' }}>
                No notifications to display
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPanel;
