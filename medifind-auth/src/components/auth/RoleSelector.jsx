import React from 'react';
import { motion } from 'framer-motion';

/**
 * RoleSelector - Tab switcher for Login page (User / Doctor)
 */
const RoleSelector = ({ activeRole, onRoleChange }) => {
  return (
    <div className="role-selector" role="tablist" aria-label="Login role" style={{ position: 'relative' }}>
      <button
        role="tab"
        aria-selected={activeRole === 'user'}
        className={`role-tab ${activeRole === 'user' ? 'active user-tab' : ''}`}
        onClick={() => onRoleChange('user')}
        type="button"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {activeRole === 'user' && (
          <motion.div
            layoutId="active-tab-bg"
            className="active-tab-indicator"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '8px',
              backgroundColor: 'var(--color-primary)',
              zIndex: -1
            }}
          />
        )}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        User Login
      </button>
      <button
        role="tab"
        aria-selected={activeRole === 'doctor'}
        className={`role-tab ${activeRole === 'doctor' ? 'active doctor-tab' : ''}`}
        onClick={() => onRoleChange('doctor')}
        type="button"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {activeRole === 'doctor' && (
          <motion.div
            layoutId="active-tab-bg"
            className="active-tab-indicator"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '8px',
              backgroundColor: 'var(--color-green)',
              zIndex: -1
            }}
          />
        )}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 3v3h8V3" />
          <path d="M4 6h16v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z" />
          <path d="M10 14h4" />
          <path d="M12 12v4" />
        </svg>
        Doctor Login
      </button>
    </div>
  );
};

export default RoleSelector;
