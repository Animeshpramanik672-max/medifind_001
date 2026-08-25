import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Heart, AlertCircle } from 'lucide-react';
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
  const isDoctor = role === 'doctor';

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
        toast.success(`Welcome back, ${data.user?.name || 'User'}!`, 'Login Successful');
        
        // Wait for success animation before redirect
        setTimeout(() => {
          if (data.user?.role === 'doctor') {
            navigate('/doctor/dashboard');
          } else if (data.user?.role === 'admin') {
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
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`auth-centered-layout ${isDoctor ? 'doctor-mode' : ''}`}>
      <AnimatedBackground />
      
      {/* Logo */}
      <motion.div 
        className="auth-centered-logo"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        <div className="auth-centered-logo-icon">
          <Heart size={18} color="white" />
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </motion.div>

      <AnimatePresence mode="wait">
        {!success ? (
          <motion.div 
            key="login-form"
            className="auth-centered-card login-card"
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={shake ? { x: [-5, 5, -5, 5, 0] } : { opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.3 } }}
            transition={shake ? { duration: 0.4 } : { duration: 0.5, ease: "easeOut", delay: 0.1 }}
          >
            <div style={{ textAlign: 'center', marginBottom: 'var(--spacing-5)' }}>
          <h1 className="auth-centered-card-title">Welcome Back!</h1>
          <p className="auth-centered-card-description" style={{ marginBottom: 0 }}>
            Login to your account to continue
          </p>
        </div>

        {/* Role Tabs */}
        <RoleSelector activeRole={role} onRoleChange={setRole} />

        <form onSubmit={handleSubmit} noValidate>
          {/* Email */}
          <div className="form-group">
            <label className="form-label required" htmlFor="email">Email Address</label>
            <div className="input-wrapper">
              <span className="input-icon"><Mail size={16} /></span>
              <input
                id="email"
                name="email"
                type="email"
                className={`form-input has-icon-left ${errors.email ? 'error' : ''} ${isDoctor ? 'Doctor-input' : ''}`}
                placeholder="Enter your email"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
                aria-invalid={!!errors.email}
              />
            </div>
            {errors.email && (
              <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div className="form-group">
            <label className="form-label required" htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              error={!!errors.password}
              isDoctor={isDoctor}
              autoComplete="current-password"
            />
            {errors.password && (
              <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.password}</p>
            )}
          </div>

          {/* Remember & Forgot */}
          <div className="form-remember-row">
            <label className="form-remember-left">
              <input
                type="checkbox"
                name="remember"
                className="form-checkbox"
                checked={form.remember}
                onChange={handleChange}
                style={{ accentColor: isDoctor ? 'var(--color-green)' : 'var(--color-primary)' }}
              />
              <label htmlFor="remember" style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-gray-text)', cursor: 'pointer' }}>
                Remember Me
              </label>
            </label>
            <button
              type="button"
              className="forgot-link"
              onClick={() => navigate('/forgot-password')}
              style={{ color: isDoctor ? 'var(--color-green)' : 'var(--color-primary)' }}
            >
              Forgot Password?
            </button>
          </div>

          <Button
            type="submit"
            variant={isDoctor ? 'Doctor' : 'primary'}
            fullWidth
            loading={loading}
            size="lg"
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>

          <SocialLogin isDoctor={isDoctor} />
        </form>

        <div className={`auth-bottom-link ${isDoctor ? 'Doctor' : ''}`}>
          Don't have an account?{' '}
          <Link to={isDoctor ? '/Doctor/register' : '/register'}>Register</Link>
        </div>
          </motion.div>
        ) : (
          <motion.div 
            key="success"
            className="auth-centered-card login-card success-card"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}
          >
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, damping: 10, delay: 0.1 }}
              style={{ 
                width: 70, height: 70, borderRadius: '50%', 
                background: isDoctor ? 'var(--color-green)' : 'var(--color-primary)', 
                display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 
              }}
            >
              <motion.svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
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
              style={{ color: 'var(--color-heading)' }}
            >
              Login Successful!
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              style={{ color: 'var(--color-gray-text)', marginTop: 10 }}
            >
              Redirecting to {isDoctor ? 'Doctor' : 'User'} Dashboard...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;
