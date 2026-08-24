import React from 'react';
import { Heart } from 'lucide-react';

/**
 * AuthHeader - the MediFind logo displayed inside auth pages
 */
const AuthHeader = ({ isDoctor = false }) => {
  return (
    <div className="auth-form-header">
      <div className={`auth-form-icon ${isDoctor ? 'Doctor' : ''}`}>
        {isDoctor ? (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={isDoctor ? '#16A34A' : '#2563EB'} strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        )}
      </div>
    </div>
  );
};

export default AuthHeader;
