import React from 'react';
import { motion } from 'framer-motion';
import { User, Stethoscope, Building2 } from 'lucide-react';

/**
 * RoleSelector - Tab switcher for Login page (User / Doctor / Hospital)
 */
const RoleSelector = ({ activeRole, onRoleChange }) => {
  return (
    <div className="role-selector" role="tablist" aria-label="Login role" style={{ position: 'relative' }}>
      {/* User Login Tab */}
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
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)',
              zIndex: -1,
            }}
          />
        )}
        <User size={15} />
        <span>User Login</span>
      </button>

      {/* Doctor Login Tab */}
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
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #15803D 0%, #16A34A 100%)',
              zIndex: -1,
            }}
          />
        )}
        <Stethoscope size={15} />
        <span>Doctor Login</span>
      </button>

      {/* Hospital Login Tab */}
      <button
        role="tab"
        aria-selected={activeRole === 'hospital'}
        className={`role-tab ${activeRole === 'hospital' ? 'active hospital-tab' : ''}`}
        onClick={() => onRoleChange('hospital')}
        type="button"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {activeRole === 'hospital' && (
          <motion.div
            layoutId="active-tab-bg"
            className="active-tab-indicator"
            transition={{ type: 'spring', stiffness: 350, damping: 30 }}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)',
              zIndex: -1,
            }}
          />
        )}
        <Building2 size={15} />
        <span>Hospital Login</span>
      </button>
    </div>
  );
};

export default RoleSelector;
