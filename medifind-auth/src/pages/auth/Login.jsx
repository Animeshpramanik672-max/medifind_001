import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Heart, AlertCircle } from 'lucide-react';
import RoleSelector from '../../components/auth/RoleSelector';
import PasswordInput from '../../components/auth/PasswordInput';
import SocialLogin from '../../components/auth/SocialLogin';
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
  const isDoctor = role === 'doctor';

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
        toast.success(`Welcome back, ${data.user?.name || 'User'}!`, 'Login Successful');
        if (data.user?.role === 'doctor') {
          navigate('/doctor/dashboard');
        } else if (data.user?.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/dashboard');
        }
      } else {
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
      {/* Logo */}
      <div className="auth-centered-logo">
        <div className="auth-centered-logo-icon">
          <Heart size={18} color="white" />
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </div>

      <div className="auth-centered-card login-card">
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
      </div>
    </div>
  );
};

export default Login;
