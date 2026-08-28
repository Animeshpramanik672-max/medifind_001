import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Calendar, User as UserIcon, Building2, Check, Clock, CheckCheck } from 'lucide-react';

const NotificationPanel = ({
  notifications = [],
  isOpen,
  onClose,
  onMarkAllRead
}) => {
  if (!isOpen) return null;

  return (
    <motion.div
      className="user-notif-dropdown"
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="notif-dropdown-header">
        <div className="notif-header-title">
          <h4>Notifications</h4>
          <span className="notif-count-pill">{notifications.filter(n => !n.isRead).length} Unread</span>
        </div>
        {notifications.some(n => !n.isRead) && (
          <button className="notif-mark-read-btn" onClick={onMarkAllRead}>
            <CheckCheck size={13} />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div className="notif-dropdown-list">
        {notifications && notifications.length > 0 ? (
          notifications.slice(0, 6).map((notif, idx) => {
            const isUnread = !notif.isRead;
            return (
              <div key={notif._id || idx} className={`notif-dropdown-item ${isUnread ? 'unread' : ''}`}>
                <div className={`notif-item-icon notif-${notif.type || 'system'}`}>
                  {notif.type === 'appointment' ? (
                    <Calendar size={15} />
                  ) : notif.type === 'doctor' ? (
                    <UserIcon size={15} />
                  ) : notif.type === 'hospital' ? (
                    <Building2 size={15} />
                  ) : (
                    <Bell size={15} />
                  )}
                </div>

                <div className="notif-item-content">
                  <p className="notif-item-message">{notif.message}</p>
                  <div className="notif-item-time">
                    <Clock size={11} />
                    <span>
                      {notif.createdAt
                        ? new Date(notif.createdAt).toLocaleDateString('en-IN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Just now'}
                    </span>
                  </div>
                </div>

                {isUnread && <span className="notif-unread-dot" />}
              </div>
            );
          })
        ) : (
          <div className="notif-dropdown-empty">
            <Bell size={28} color="#94a3b8" />
            <p>No new notifications at this time.</p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default NotificationPanel;
