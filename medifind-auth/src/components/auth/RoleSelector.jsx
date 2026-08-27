import React from 'react';
import { motion } from 'framer-motion';
import { User, Stethoscope, Building2 } from 'lucide-react';

/**
 * RoleSelector - Premium 3-Tab switcher for Login page (User / Doctor / Hospital)
 */
const RoleSelector = ({ activeRole, onRoleChange }) => {
  const roles = [
    {
      id: 'user',
      label: 'Patient',
      sublabel: 'User Portal',
      icon: User,
      gradient: 'linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%)',
      shadowColor: 'rgba(37, 99, 235, 0.35)',
    },
    {
      id: 'doctor',
      label: 'Doctor',
      sublabel: 'Physician',
      icon: Stethoscope,
      gradient: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
      shadowColor: 'rgba(16, 185, 129, 0.35)',
    },
    {
      id: 'hospital',
      label: 'Hospital',
      sublabel: 'Facility',
      icon: Building2,
      gradient: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)',
      shadowColor: 'rgba(2, 132, 199, 0.35)',
    },
  ];

  return (
    <div className="role-selector" role="tablist" aria-label="Select login role">
      {roles.map((r) => {
        const IconComponent = r.icon;
        const isActive = activeRole === r.id;
        return (
          <button
            key={r.id}
            role="tab"
            aria-selected={isActive}
            className={`role-tab ${isActive ? 'active' : ''}`}
            onClick={() => onRoleChange(r.id)}
            type="button"
          >
            {isActive && (
              <motion.div
                layoutId="active-role-pill"
                className="active-tab-indicator"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '10px',
                  background: r.gradient,
                  boxShadow: `0 4px 14px ${r.shadowColor}`,
                  zIndex: -1,
                }}
              />
            )}
            <span className="role-tab-icon-wrap">
              <IconComponent size={16} />
            </span>
            <span className="role-tab-text-wrap">
              <span className="role-tab-main">{r.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default RoleSelector;
