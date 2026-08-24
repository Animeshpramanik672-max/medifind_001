import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Heart, AlertCircle, CheckCircle2 } from 'lucide-react';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordStrength, { checkPassword } from '../../components/auth/PasswordStrength';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import { changePassword } from '../../services/authService';
import { validateStrongPassword, validatePasswordMatch } from '../../utils/validation';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';
import './ChangePassword.css';

const ChangePassword = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const { checks, strength } = checkPassword(form.newPassword);
  const requirements = [
    { key: 'length', label: 'At least 8 characters', met: checks.length },
    { key: 'uppercase', label: 'One uppercase letter', met: checks.uppercase },
    { key: 'number', label: 'One number', met: checks.number },
    { key: 'special', label: 'One special character', met: checks.special },
  ];

  const validate = () => {
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Current password is required.';
    errs.newPassword = validateStrongPassword(form.newPassword);
    errs.confirmPassword = validatePasswordMatch(form.newPassword, form.confirmPassword);
    Object.keys(errs).forEach((k) => { if (!errs[k]) delete errs[k]; });
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const data = await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      if (data.success) {
        setSuccess(true);
        toast.success('Password updated successfully.', 'Success');
        setTimeout(() => navigate('/dashboard'), 2000);
      } else {
        toast.error(data.message || 'Failed to update password.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="change-password-layout">
      <div className="change-password-card">
        <div className="change-password-header">
          <div className="auth-centered-logo" style={{ justifyContent: 'flex-start', marginBottom: 'var(--spacing-4)' }}>
            <div className="auth-centered-logo-icon">
              <Heart size={18} color="white" />
            </div>
            <span className="auth-centered-logo-text">MediFind</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 44, background: 'var(--color-primary-light)', borderRadius: '50%' }}>
              <Lock size={22} color="var(--color-primary)" />
            </div>
            <div>
              <h1 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, color: 'var(--color-dark)', letterSpacing: '-0.02em' }}>
                Change Password
              </h1>
              <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-text)' }}>
                Update your account password
              </p>
            </div>
          </div>
        </div>

        {success ? (
          <div className="change-password-success">
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)' }}>
              <CheckCircle2 size={24} color="var(--color-success)" />
              <div>
                <p style={{ fontWeight: 600, color: '#065F46', fontSize: 'var(--font-size-sm)' }}>Password updated successfully.</p>
                <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gray-text)' }}>Redirecting to dashboard...</p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            {/* Current Password */}
            <div className="form-group">
              <label className="form-label required" htmlFor="currentPassword">Current Password</label>
              <PasswordInput
                id="currentPassword"
                name="currentPassword"
                value={form.currentPassword}
                onChange={handleChange}
                placeholder="Enter current password"
                error={!!errors.currentPassword}
                autoComplete="current-password"
              />
              {errors.currentPassword && (
                <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.currentPassword}</p>
              )}
            </div>

            <div style={{ height: 1, background: 'var(--color-border)', margin: 'var(--spacing-4) 0' }} />

            {/* New Password */}
            <div className="form-group">
              <label className="form-label required" htmlFor="newPassword">New Password</label>
              <PasswordInput
                id="newPassword"
                name="newPassword"
                value={form.newPassword}
                onChange={handleChange}
                placeholder="Enter new password"
                error={!!errors.newPassword}
                autoComplete="new-password"
              />
              <PasswordStrength password={form.newPassword} />
              {errors.newPassword && (
                <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.newPassword}</p>
              )}
            </div>

            {/* Requirements */}
            {form.newPassword && (
              <div style={{ marginBottom: 'var(--spacing-4)', padding: 'var(--spacing-3)', background: 'var(--color-gray-light)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                <p style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: 'var(--color-dark)', marginBottom: 'var(--spacing-2)' }}>Password requirements:</p>
                {requirements.map(({ key, label, met }) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--font-size-xs)', color: met ? 'var(--color-success)' : 'var(--color-gray-text)', marginBottom: 3 }}>
                    <CheckCircle2 size={13} color={met ? 'var(--color-success)' : '#CBD5E1'} />
                    {label}
                  </div>
                ))}
              </div>
            )}

            {/* Confirm Password */}
            <div className="form-group">
              <label className="form-label required" htmlFor="confirmPassword">Confirm New Password</label>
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
                <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.confirmPassword}</p>
              )}
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 'var(--spacing-3)', marginTop: 'var(--spacing-2)' }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => navigate(-1)}
                disabled={loading}
              >
                Cancel
              </button>
              <Button
                type="submit"
                variant="primary"
                loading={loading}
                disabled={loading}
                style={{ flex: 1 }}
              >
                {loading ? 'Updating...' : 'Update Password'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default ChangePassword;
