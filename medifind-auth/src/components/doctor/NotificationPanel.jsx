import React, { useState, useRef, useEffect } from 'react';
import { Bell, Check, CheckCheck, Clock, Calendar, User, ShieldAlert, Sparkles, X } from 'lucide-react';

const NotificationPanel = ({
  notifications = [],
  onNavigateAppointments,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState(notifications);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setItems(notifications);
  }, [notifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = items.filter(n => !n.read).length;

  const markAllAsRead = () => {
    setItems(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markAsRead = (id) => {
    setItems(prev => prev.map(n => n.id === id ? ({ ...n, read: true }) : n));
  };

  return (
    <div className="doctor-notification-wrapper" ref={dropdownRef}>
      <button
        className="doctor-top-icon-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Doctor Notifications"
        title="Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="doctor-notif-pill-badge">{unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className="doctor-notif-dropdown">
          <div className="doctor-notif-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h4>Notifications</h4>
              {unreadCount > 0 && (
                <span className="notif-count-chip">{unreadCount} new</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button className="mark-all-read-btn" onClick={markAllAsRead}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="doctor-notif-list">
            {items.length === 0 ? (
              <div className="notif-empty-state">
                <Sparkles size={24} color="#4285F4" />
                <p>All caught up! No unread notifications.</p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`doctor-notif-item ${item.read ? 'read' : 'unread'}`}
                  onClick={() => {
                    markAsRead(item.id);
                    if (item.actionRoute === 'appointments' && onNavigateAppointments) {
                      onNavigateAppointments();
                      setIsOpen(false);
                    }
                  }}
                >
                  <div className={`notif-type-icon ${item.type || 'info'}`}>
                    {item.type === 'booking' ? <Calendar size={14} /> :
                     item.type === 'urgent' ? <ShieldAlert size={14} /> :
                     <Clock size={14} />}
                  </div>

                  <div className="notif-text-wrap">
                    <strong className="notif-title">{item.title}</strong>
                    <p className="notif-message">{item.message}</p>
                    <span className="notif-time">{item.time}</span>
                  </div>

                  {!item.read && <span className="notif-unread-dot" />}
                </div>
              ))
            )}
          </div>

          <div className="doctor-notif-footer">
            <button
              className="view-all-notifs-btn"
              onClick={() => {
                if (onNavigateAppointments) onNavigateAppointments();
                setIsOpen(false);
              }}
            >
              View Appointment Requests →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPanel;
