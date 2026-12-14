import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowLeft, AlertCircle, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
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
      errs.password = 'Administrator password is required.';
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
    <div className="admin-arch-page">
      <div className="admin-arch-container">
        {/* Left Column: Clean Centered Form */}
        <section className="admin-arch-form-col">
          <div className="admin-arch-form-box">
            <div className="admin-arch-brand-pill">
              <ShieldCheck size={14} /> MediFind Admin Console
            </div>

            <h1 className="admin-arch-heading">Welcome Back!!</h1>

            {/* Mobile-only Arch Illustration Banner matching phone reference */}
            <div className="admin-arch-mobile-hero" aria-hidden="true">
              <div className="admin-arch-mobile-shape">
                <img
                  src="/images/admin-3d-operator.jpg"
                  alt=""
                  className="admin-arch-3d-img"
                />
              </div>
            </div>

            <form onSubmit={handleSubmit} className="admin-arch-form" noValidate>
              {/* Notched Pill Email Field */}
              <div className="admin-arch-field-wrap">
                <div className={`admin-arch-pill-field ${errors.email ? 'has-error' : ''}`}>
                  <span className="admin-arch-notch-label">Email</span>
                  <Mail size={16} className="admin-arch-field-icon" />
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    className="admin-arch-input"
                    placeholder="medifind801638@gmail.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    disabled={loading}
                  />
                </div>
                {errors.email && (
                  <p className="admin-arch-error">
                    <AlertCircle size={12} /> {errors.email}
                  </p>
                )}
              </div>

              {/* Notched Pill Password Field */}
              <div className="admin-arch-field-wrap">
                <div className={`admin-arch-pill-field ${errors.password ? 'has-error' : ''}`}>
                  <span className="admin-arch-notch-label">Password</span>
                  <Lock size={16} className="admin-arch-field-icon" />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    className="admin-arch-input"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="admin-arch-eye-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex="-1"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="admin-arch-error">
                    <AlertCircle size={12} /> {errors.password}
                  </p>
                )}
              </div>

              <button type="submit" className="admin-arch-submit-btn" disabled={loading}>
                {loading ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <span className="admin-arch-spinner" /> Signing in...
                  </span>
                ) : (
                  'Login'
                )}
              </button>
            </form>

            <div className="admin-arch-divider">
              <span>or</span>
            </div>

            <div className="admin-arch-footer">
              <p className="admin-arch-sec-note">
                Protected gateway · Authorized MediFind administrators only
              </p>
              <Link to="/login" className="admin-arch-portal-link">
                <ArrowLeft size={14} /> Back to <span>Public Portal</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Right Column: Soft Peach Arch + 3D Character Illustration */}
        <section className="admin-arch-visual-col" aria-hidden="true">
          <div className="admin-arch-backdrop">
            <img
              src="/images/admin-3d-operator.jpg"
              alt="MediFind System Administrator"
              className="admin-arch-3d-img desktop"
            />
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminLogin;
