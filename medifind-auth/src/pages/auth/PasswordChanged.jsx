import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import Button from '../../components/common/Button';
import '../../styles/auth.css';
import '../../styles/buttons.css';
import './PasswordChanged.css';

const PasswordChanged = () => {
  const navigate = useNavigate();

  return (
    <div className="auth-centered-layout">
      <div className="auth-centered-logo">
        <div className="auth-centered-logo-icon">
          <Heart size={18} color="white" />
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </div>

      <div className="auth-centered-card password-changed-card">
        {/* Animated success checkmark */}
        <div className="success-icon-wrapper">
          <svg
            className="success-checkmark"
            viewBox="0 0 80 80"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle className="success-circle" cx="40" cy="40" r="36" />
            <path
              className="success-check"
              d="M24 41 L35 52 L57 30"
              fill="none"
              stroke="white"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h1 className="auth-centered-card-title" style={{ marginTop: 'var(--spacing-4)' }}>
          Password Changed Successfully!
        </h1>
        <p className="auth-centered-card-description">
          Your password has been changed successfully.<br />
          You can now login with your new password.
        </p>

        <Button
          variant="primary"
          fullWidth
          size="lg"
          onClick={() => navigate('/login')}
        >
          Go to Login
        </Button>
      </div>
    </div>
  );
};

export default PasswordChanged;
