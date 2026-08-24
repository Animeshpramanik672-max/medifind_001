import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowLeft, AlertCircle, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import './admin.css';

const AdminLogin = () => {
  const navigate = useNavigate();
  const { adminLogin } = useAuth();
  const { toast } = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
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
      errs.email = 'Please enter a valid administrator email address (e.g. admin@example.com).';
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

  return (
    <div className="admin-login-layout">
      <div className="admin-login-bg-glow" />

      <div className="admin-login-card">
        <div style={{ textAlign: 'center' }}>
          <div className="admin-login-badge">
            <Shield size={14} /> Security Gateway
          </div>

          <div className="admin-login-header">
            <h1>Admin Portal</h1>
            <p>Authorized personnel only. All access attempts are monitored and logged.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="admin-input-group">
            <label htmlFor="admin-email">Administrator Email</label>
            <div className="admin-input-wrapper">
              <span className="input-icon"><Mail size={16} /></span>
              <input
                id="admin-email"
                name="email"
                type="email"
                className="admin-input"
                placeholder="Enter administrator email (e.g. admin@medifind.com)"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                disabled={loading}
              />
            </div>
            {errors.email && (
              <p style={{ color: '#f87171', fontSize: '0.75rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {errors.email}
              </p>
            )}
          </div>

          <div className="admin-input-group">
            <label htmlFor="admin-password">Master Key / Password</label>
            <div className="admin-input-wrapper">
              <span className="input-icon"><Lock size={16} /></span>
              <input
                id="admin-password"
                name="password"
                type="password"
                className="admin-input"
                placeholder="Enter administrator password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                disabled={loading}
              />
            </div>
            {errors.password && (
              <p style={{ color: '#f87171', fontSize: '0.75rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <AlertCircle size={12} /> {errors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="admin-btn"
            disabled={loading}
          >
            {loading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <KeyRound size={16} /> Authenticate & Access
              </>
            )}
          </button>
        </form>

        <div style={{ marginTop: '2rem', textAlign: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1.25rem' }}>
          <Link
            to="/login"
            style={{ color: '#94a3b8', fontSize: '0.8125rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <ArrowLeft size={14} /> Back to MediFind Public Portal
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
