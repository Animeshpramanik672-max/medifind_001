import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Heart, AlertCircle, Building2, Stethoscope, User, Sparkles, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import RoleSelector from '../../components/auth/RoleSelector';
import PasswordInput from '../../components/auth/PasswordInput';
import SocialLogin from '../../components/auth/SocialLogin';
import AnimatedBackground from '../../components/auth/AnimatedBackground';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateLoginForm } from '../../utils/validation';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';
import '../../components/auth/RoleSelector.css';
import './Login.css';

const ROLE_META = {
  user: {
    title: 'Welcome Back!',
    subtitle: 'Sign in to access your healthcare portal and appointments',
    badge: 'Patient Portal',
    badgeIcon: User,
    color: '#4285F4',
    gradient: 'linear-gradient(135deg, #174EA6 0%, #4285F4 100%)',
    badgeBg: '#D2E3FC',
    badgeColor: '#174EA6',
    emailLabel: 'Email Address',
    emailPlaceholder: 'Enter your registered email',
    buttonText: 'Login as Patient',
    registerText: "Don't have a patient account?",
    registerLinkText: 'Register here',
    registerPath: '/register',
    forgotPath: '/forgot-password',
  },
  doctor: {
    title: 'Doctor Portal Login',
    subtitle: 'Sign in to manage patient appointments, schedules, and clinical notes',
    badge: 'Doctor Console',
    badgeIcon: Stethoscope,
    color: '#34A853',
    gradient: 'linear-gradient(135deg, #34A853 0%, #174EA6 100%)',
    badgeBg: 'rgba(52, 168, 83, 0.14)',
    badgeColor: '#34A853',
    emailLabel: 'Doctor Professional Email',
    emailPlaceholder: 'doctor@hospital.org or registered email',
    buttonText: 'Login to Doctor Portal',
    registerText: "Don't have a doctor profile?",
    registerLinkText: 'Register as Doctor',
    registerPath: '/doctor/register',
    forgotPath: '/forgot-password',
  },
  hospital: {
    title: 'Hospital Partner Login',
    subtitle: 'Sign in to manage facility beds, medical staff, and emergency services',
    badge: 'Hospital Console',
    badgeIcon: Building2,
    color: '#174EA6',
    gradient: 'linear-gradient(135deg, #174EA6 0%, #4285F4 100%)',
    badgeBg: '#D2E3FC',
    badgeColor: '#174EA6',
    emailLabel: 'Official Hospital Email',
    emailPlaceholder: 'admin@hospital.org or official email',
    buttonText: 'Login to Hospital Console',
    registerText: "Don't have a hospital account?",
    registerLinkText: 'Register Hospital',
    registerPath: '/hospital/register',
    forgotPath: '/hospital/forgot-password',
  },
};

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { toast } = useToast();
  const [role, setRole] = useState('user');
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [shake, setShake] = useState(false);

  const currentRoleMeta = ROLE_META[role] || ROLE_META.user;
  const isDoctor = role === 'doctor';
  const isHospital = role === 'hospital';
  const BadgeIcon = currentRoleMeta.badgeIcon;

  const triggerShake = () => {
    setShake(true);
    setTimeout(() => setShake(false), 500);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { isValid, errors: errs } = validateLoginForm(form);
    if (!isValid) {
      setErrors(errs);
      triggerShake();
      toast.error('Please fix the errors before continuing.', 'Validation Error');
      return;
    }

    setLoading(true);
    try {
      const data = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role,
      });

      if (data.success) {
        setSuccess(true);
        const accountName = data.user?.name || data.user?.hospitalName || data.hospital?.hospitalName || 'User';
        toast.success(`Welcome back, ${accountName}!`, 'Login Successful');

        // Smooth transition before redirect
        setTimeout(() => {
          const authRole = data.user?.role || data.hospital?.role || role;
          if (authRole === 'hospital') {
            navigate('/hospital/dashboard');
          } else if (authRole === 'doctor') {
            navigate('/doctor/dashboard');
          } else if (authRole === 'admin') {
            navigate('/admin/dashboard');
          } else {
            navigate('/dashboard');
          }
        }, 1200);
      } else {
        triggerShake();
        toast.error(data.message || 'Invalid email or password.', 'Login Failed');
      }
    } catch (err) {
      triggerShake();
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`auth-centered-layout ${isDoctor ? 'doctor-mode' : ''} ${isHospital ? 'hospital-mode' : ''}`}>
      <AnimatedBackground />

      {/* Brand Header */}
      <motion.div
        className="auth-centered-logo"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div
          className="auth-centered-logo-icon"
          style={{ background: currentRoleMeta.gradient }}
        >
          {isHospital ? (
            <Building2 size={18} color="white" />
          ) : isDoctor ? (
            <Stethoscope size={18} color="white" />
          ) : (
            <Heart size={18} color="white" />
          )}
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </motion.div>

      <AnimatePresence mode="wait">
        {!success ? (
          <motion.div
            key="login-form"
            className="auth-centered-card login-card"
            initial={{ opacity: 0, y: 25, scale: 0.98 }}
            animate={shake ? { x: [-5, 5, -5, 5, 0] } : { opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
            transition={shake ? { duration: 0.4 } : { duration: 0.4, ease: 'easeOut' }}
          >
            {/* Header with Dynamic Role Tag */}
            <div className="login-card-header">
              <motion.span
                key={role + '-badge'}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="login-role-badge"
                style={{
                  background: currentRoleMeta.badgeBg,
                  color: currentRoleMeta.badgeColor,
                }}
              >
                <BadgeIcon size={13} />
                <span>{currentRoleMeta.badge}</span>
              </motion.span>

              <h1 className="auth-centered-card-title">{currentRoleMeta.title}</h1>
              <p className="auth-centered-card-description">{currentRoleMeta.subtitle}</p>
            </div>

            {/* 3-Role Tab Switcher */}
            <RoleSelector activeRole={role} onRoleChange={setRole} />

            <form onSubmit={handleSubmit} noValidate className="login-form">
              {/* Email */}
              <div className="form-group">
                <label className="form-label required" htmlFor="email">
                  {currentRoleMeta.emailLabel}
                </label>
                <div className="input-wrapper">
                  <span className="input-icon">
                    <Mail size={16} />
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className={`form-input has-icon-left ${errors.email ? 'error' : ''} ${
                      isDoctor ? 'Doctor-input' : isHospital ? 'hospital-input' : ''
                    }`}
                    placeholder={currentRoleMeta.emailPlaceholder}
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                  />
                </div>
                {errors.email && (
                  <p className="form-error" role="alert">
                    <AlertCircle size={13} /> {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="form-group">
                <label className="form-label required" htmlFor="password">
                  Password
                </label>
                <PasswordInput
                  id="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your account password"
                  error={!!errors.password}
                  isDoctor={isDoctor}
                  autoComplete="current-password"
                />
                {errors.password && (
                  <p className="form-error" role="alert">
                    <AlertCircle size={13} /> {errors.password}
                  </p>
                )}
              </div>

              {/* Remember & Forgot Password Row */}
              <div className="form-remember-row">
                <label className="form-remember-left">
                  <input
                    type="checkbox"
                    name="remember"
                    className="form-checkbox"
                    checked={form.remember}
                    onChange={handleChange}
                    style={{ accentColor: currentRoleMeta.color }}
                  />
                  <span className="form-remember-text">Remember Me</span>
                </label>
                <button
                  type="button"
                  className="forgot-link"
                  onClick={() => navigate(currentRoleMeta.forgotPath)}
                  style={{ color: currentRoleMeta.color }}
                >
                  Forgot Password?
                </button>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={loading}
                size="lg"
                style={{
                  background: currentRoleMeta.gradient,
                  borderColor: currentRoleMeta.color,
                  boxShadow: `0 4px 14px ${currentRoleMeta.color}40`,
                }}
              >
                {loading ? 'Authenticating...' : currentRoleMeta.buttonText}
              </Button>

              {/* Social Login (Patients & Doctors only) */}
              {!isHospital && <SocialLogin isDoctor={isDoctor} />}
            </form>

            {/* Bottom Registration Link */}
            <div className="auth-bottom-link">
              {currentRoleMeta.registerText}{' '}
              <Link
                to={currentRoleMeta.registerPath}
                style={{ color: currentRoleMeta.color, fontWeight: 700 }}
              >
                {currentRoleMeta.registerLinkText}
              </Link>
            </div>

            {/* Admin Console Link */}
            <div style={{ textAlign: 'center', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #E2E8F0' }}>
              <Link
                to="/admin/login"
                style={{
                  fontSize: '13px',
                  color: '#64748B',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  textDecoration: 'none',
                  fontWeight: 600,
                  transition: 'color 0.2s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#0F172A')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#64748B')}
              >
                <Shield size={14} /> Admin Portal Gateway
              </Link>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            className="auth-centered-card login-card success-card"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '320px',
            }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 12, delay: 0.1 }}
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: currentRoleMeta.gradient,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
                boxShadow: `0 6px 20px ${currentRoleMeta.color}50`,
              }}
            >
              <motion.svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <motion.polyline
                  points="20 6 9 17 4 12"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                />
              </motion.svg>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              style={{ color: 'var(--color-heading, #0F172A)', margin: 0 }}
            >
              Login Successful!
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              style={{ color: 'var(--color-gray-text, #64748B)', marginTop: 8 }}
            >
              Redirecting to {role === 'hospital' ? 'Hospital' : role === 'doctor' ? 'Doctor' : 'User'} Dashboard...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;
