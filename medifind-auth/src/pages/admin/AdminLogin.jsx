import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowLeft, AlertCircle, KeyRound, Eye, EyeOff, ShieldCheck, Activity } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import FloatingMedicalBg from '../../components/admin/FloatingMedicalBg';
import './admin.css';

const AdminLogin = () => {
  const navigate = useNavigate();
  const { adminLogin } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    const emailValue = form.email.trim();
    if (!emailValue) {
      errs.email = 'Administrator email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      errs.email = 'Please enter a valid administrator email address.';
    }

    if (!form.password) {
      errs.password = 'Administrator master key password is required.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please enter a valid administrator email and password.', 'Validation Error');
      return;
    }

    setLoading(true);
    try {
      const data = await adminLogin({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (data.success) {
        toast.success(`Welcome back, ${data.user?.name || 'Administrator'}!`, 'Access Granted');
        navigate('/admin/dashboard');
      } else {
        toast.error(data.message || 'Authentication failed. Invalid credentials.', 'Login Failed');
      }
    } catch (err) {
      toast.error(err.message || 'Unable to authenticate administrator.', 'Access Denied');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = () => {
    setForm({
      email: 'medifind801638@gmail.com',
      password: form.password,
    });
  };

  return (
    <div className="admin-login-layout">
      {/* 3D Floating Medical Ambient Background */}
      <FloatingMedicalBg />

      <div className="admin-login-bg-glow" />
      <div className="admin-login-bg-glow-secondary" />

      <div className="admin-login-card">
        {/* Top Emblem & Badge */}
        <div style={{ textAlign: 'center' }}>
          <div className="admin-login-shield-icon">
            <ShieldCheck size={28} />
          </div>

          <div className="admin-login-badge">
            <span className="admin-pulse-dot" /> High Security Gateway
          </div>

          <div className="admin-login-header">
            <h1>MediFind Admin Console</h1>
            <p>Authorized personnel only. All administrative access attempts are monitored and logged.</p>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} noValidate>
          {/* Email Input */}
          <div className="admin-input-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label htmlFor="admin-email">Administrator Email</label>
              <button
                type="button"
                className="admin-quick-fill-btn"
                onClick={handleQuickFill}
                title="Fill Super Admin email"
              >
                Use Super Admin
              </button>
            </div>
            <div className="admin-input-wrapper">
              <span className="input-icon"><Mail size={16} /></span>
              <input
                id="admin-email"
                name="email"
                type="email"
                className={`admin-input ${errors.email ? 'input-error' : ''}`}
                placeholder="medifind801638@gmail.com"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                disabled={loading}
              />
            </div>
            {errors.email && (
              <p className="admin-field-error">
                <AlertCircle size={12} /> {errors.email}
              </p>
            )}
          </div>

          {/* Password Input */}
          <div className="admin-input-group">
            <label htmlFor="admin-password">Master Key / Password</label>
            <div className="admin-input-wrapper">
              <span className="input-icon"><Lock size={16} /></span>
              <input
                id="admin-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                className={`admin-input ${errors.password ? 'input-error' : ''}`}
                placeholder="Enter administrator password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && (
              <p className="admin-field-error">
                <AlertCircle size={12} /> {errors.password}
              </p>
            )}
          </div>

          {/* Security Status Chip */}
          <div className="admin-security-chip">
            <Shield size={12} color="#10b981" />
            <span>256-bit Encrypted Session • TLS 1.3 Active</span>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="admin-btn"
            disabled={loading}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span className="admin-spinner" /> Authenticating Access...
              </span>
            ) : (
              <>
                <KeyRound size={16} /> Authenticate & Access Console
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div className="admin-login-footer">
          <Link to="/login" className="admin-back-link">
            <ArrowLeft size={14} /> Back to MediFind Public Portal
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
