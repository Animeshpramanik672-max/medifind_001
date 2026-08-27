import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, Building2, AlertCircle, ArrowLeft } from 'lucide-react';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import * as hospitalAuthService from '../../services/hospitalAuthService';
import { validateEmail } from '../../utils/validation';
import { motion } from 'framer-motion';
import AnimatedBackground from '../../components/auth/AnimatedBackground';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';

const HospitalForgotPassword = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validateEmail(email);
    if (err) {
      setEmailError(err);
      return;
    }

    setLoading(true);
    try {
      const data = await hospitalAuthService.sendForgotPasswordOTP({
        email: email.trim().toLowerCase(),
      });
      if (data.success) {
        setSent(true);
        toast.success('Password reset code sent to hospital email.', 'Email Sent');
        setTimeout(() => {
          navigate('/hospital/verify-email', {
            state: { email: email.trim().toLowerCase(), isForgotPassword: true, isHospital: true },
          });
        }, 1800);
      } else {
        toast.error(data.message || 'Failed to send reset code.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-centered-layout hospital-mode">
      <AnimatedBackground />

      {/* Logo */}
      <motion.div
        className="auth-centered-logo"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div
          className="auth-centered-logo-icon"
          style={{ background: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)' }}
        >
          <Building2 size={18} color="white" />
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </motion.div>

      <motion.div
        className="auth-centered-card"
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut', delay: 0.1 }}
      >
        <div
          className="auth-centered-card-icon"
          style={{ background: '#E0F2FE' }}
        >
          <Lock size={32} color="#0284C7" />
        </div>

        <h1 className="auth-centered-card-title">Hospital Password Recovery</h1>
        <p className="auth-centered-card-description">
          Enter the registered official email of your hospital and we will send a password reset verification code.
        </p>

        {sent ? (
          <div
            style={{
              background: '#F0FDF4',
              border: '1px solid #BBF7D0',
              borderRadius: 'var(--radius-lg, 12px)',
              padding: 'var(--spacing-4, 16px)',
              color: '#166534',
              fontSize: 'var(--font-size-sm, 14px)',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--spacing-2, 8px)',
              justifyContent: 'center',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M20 6L9 17l-5-5" />
            </svg>
            Verification code sent. Redirecting to verification...
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate style={{ textAlign: 'left' }}>
            <div className="form-group">
              <label className="form-label required" htmlFor="email">
                Official Hospital Email
              </label>
              <div className="input-wrapper">
                <span className="input-icon">
                  <Mail size={16} />
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  className={`form-input has-icon-left ${emailError ? 'error' : ''}`}
                  placeholder="contact@hospital.org"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  autoComplete="email"
                  aria-invalid={!!emailError}
                />
              </div>
              {emailError && (
                <p className="form-error" role="alert">
                  <AlertCircle size={13} /> {emailError}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              size="lg"
              style={{
                background: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)',
                borderColor: '#0284C7',
              }}
            >
              {loading ? 'Sending Code...' : 'Send Reset Code'}
            </Button>
          </form>
        )}

        <button
          type="button"
          className="auth-back-link forgot-link"
          onClick={() => navigate('/login')}
          style={{ margin: 'var(--spacing-4, 16px) auto 0', display: 'flex' }}
        >
          <ArrowLeft size={16} /> Back to Login
        </button>
      </motion.div>
    </div>
  );
};

export default HospitalForgotPassword;
