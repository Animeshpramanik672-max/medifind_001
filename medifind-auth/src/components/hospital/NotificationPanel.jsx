import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, Clock, ShieldAlert, BedDouble, CheckCircle2, Sparkles } from 'lucide-react';

const NotificationPanel = ({ notifications = [], onNavigateTab }) => {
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
    <div className="hosp-notification-wrapper" ref={dropdownRef}>
      <button
        className="hosp-top-icon-btn"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Hospital Notifications"
        title="Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="hosp-notif-pill-badge">{unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className="hosp-notif-dropdown">
          <div className="hosp-notif-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h4>Operations Notifications</h4>
              {unreadCount > 0 && (
                <span className="hosp-notif-chip">{unreadCount} new</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button className="hosp-mark-read-btn" onClick={markAllAsRead}>
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="hosp-notif-list">
            {items.length === 0 ? (
              <div className="hosp-notif-empty">
                <Sparkles size={24} color="#0284c7" />
                <p>All operations normal. No unread alerts.</p>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`hosp-notif-item ${item.read ? 'read' : 'unread'}`}
                  onClick={() => {
                    markAsRead(item.id);
                    if (item.tab && onNavigateTab) {
                      onNavigateTab(item.tab);
                      setIsOpen(false);
                    }
                  }}
                >
                  <div className={`hosp-notif-icon ${item.type || 'info'}`}>
                    {item.type === 'emergency' ? <ShieldAlert size={14} /> :
                     item.type === 'bed' ? <BedDouble size={14} /> :
                     <Clock size={14} />}
                  </div>

                  <div className="hosp-notif-text">
                    <strong>{item.title}</strong>
                    <p>{item.message}</p>
                    <span>{item.time}</span>
                  </div>

                  {!item.read && <span className="hosp-notif-unread-dot" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPanel;
