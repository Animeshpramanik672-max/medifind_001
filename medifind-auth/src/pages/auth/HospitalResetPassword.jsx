import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { KeyRound, Building2, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordStrength, { checkPassword } from '../../components/auth/PasswordStrength';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import * as hospitalAuthService from '../../services/hospitalAuthService';
import { validateStrongPassword, validatePasswordMatch } from '../../utils/validation';
import { motion } from 'framer-motion';
import AnimatedBackground from '../../components/auth/AnimatedBackground';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';

const HospitalResetPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const email = location.state?.email || '';
  const otp = location.state?.otp || '';

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const { checks, strength } = checkPassword(form.password);

  const requirements = [
    { key: 'length', label: 'At least 8 characters', met: checks.length },
    { key: 'uppercase', label: 'One uppercase letter', met: checks.uppercase },
    { key: 'number', label: 'One number', met: checks.number },
    { key: 'special', label: 'One special character', met: checks.special },
  ];

  const isPasswordValid = strength === 'strong' || strength === 'medium';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const pwErr = validateStrongPassword(form.password);
    const confirmErr = validatePasswordMatch(form.password, form.confirmPassword);
    if (pwErr || confirmErr) {
      setErrors({ password: pwErr, confirmPassword: confirmErr });
      return;
    }

    setLoading(true);
    try {
      const data = await hospitalAuthService.resetPassword({
        email,
        otp,
        newPassword: form.password,
      });

      if (data.success) {
        toast.success('Hospital password reset successfully!', 'Success');
        navigate('/password-changed');
      } else {
        toast.error(data.message || 'Failed to reset password.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  const isDisabled =
    !form.password ||
    !form.confirmPassword ||
    form.password !== form.confirmPassword ||
    !isPasswordValid ||
    loading;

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
          style={{ background: 'linear-gradient(135deg, #4285F4 0%, #4285F4 100%)' }}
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
          style={{ background: '#D2E3FC' }}
        >
          <KeyRound size={32} color="#4285F4" />
        </div>

        <h1 className="auth-centered-card-title">Set New Password</h1>
        <p className="auth-centered-card-description">
          Enter your new password for hospital account {email ? `(${email})` : ''}.
        </p>

        <form onSubmit={handleSubmit} noValidate style={{ textAlign: 'left' }}>
          <div className="form-group">
            <label className="form-label required" htmlFor="password">
              New Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter new password"
              error={!!errors.password}
              autoComplete="new-password"
            />
            <PasswordStrength password={form.password} />
            {errors.password && (
              <p className="form-error" role="alert">
                <AlertCircle size={13} /> {errors.password}
              </p>
            )}
          </div>

          {/* Requirements checklist */}
          {form.password && (
            <div style={{ marginBottom: 'var(--spacing-4, 16px)' }}>
              {requirements.map(({ key, label, met }) => (
                <div
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: 'var(--font-size-xs, 12px)',
                    color: met ? 'var(--color-success, #34A853)' : 'var(--color-gray-text, #64748B)',
                    marginBottom: '3px',
                    transition: 'color 0.25s',
                  }}
                >
                  <CheckCircle2
                    size={13}
                    color={met ? 'var(--color-success, #34A853)' : '#CBD5E1'}
                  />
                  {label}
                </div>
              ))}
            </div>
          )}

          <div className="form-group">
            <label className="form-label required" htmlFor="confirmPassword">
              Confirm New Password
            </label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm your new password"
              error={!!errors.confirmPassword}
              autoComplete="new-password"
            />
            {errors.confirmPassword && (
              <p className="form-error" role="alert">
                <AlertCircle size={13} /> {errors.confirmPassword}
              </p>
            )}
            {form.confirmPassword &&
              form.password !== form.confirmPassword &&
              !errors.confirmPassword && (
                <p className="form-error" role="alert">
                  <AlertCircle size={13} /> Passwords do not match.
                </p>
              )}
          </div>

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={loading}
            disabled={isDisabled}
            size="lg"
            style={{
              background: 'linear-gradient(135deg, #4285F4 0%, #4285F4 100%)',
              borderColor: '#4285F4',
            }}
          >
            {loading ? 'Updating Password...' : 'Reset Hospital Password'}
          </Button>
        </form>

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

export default HospitalResetPassword;
