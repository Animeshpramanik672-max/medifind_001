import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Mail, Phone, Calendar, Lock, AlertCircle, ShieldCheck,
  Heart, Stethoscope, Calendar as CalendarIcon, Phone as PhoneIcon
} from 'lucide-react';
import AuthIllustration from '../../components/auth/AuthIllustration';
import AuthHeader from '../../components/auth/AuthHeader';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordStrength from '../../components/auth/PasswordStrength';
import SocialLogin from '../../components/auth/SocialLogin';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateRegisterForm } from '../../utils/validation';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';

const FEATURES = [
  { icon: <CalendarIcon size={16} />, text: 'Book Appointments' },
  { icon: <Stethoscope size={16} />, text: 'Find Doctors & Hospitals' },
  { icon: <PhoneIcon size={16} />, text: 'Emergency Support' },
  { icon: <Heart size={16} />, text: 'Health Information' },
];

const SECURITY_CARDS = [
  { icon: <ShieldCheck size={18} />, title: 'Data Encryption', desc: 'End-to-end encrypted transmission' },
  { icon: <Lock size={18} />, title: 'Secure Access', desc: 'Role-based secure access control' },
  { icon: <User size={18} />, title: 'Privacy Protected', desc: 'Your privacy is our highest priority' },
];

const initialState = {
  fullName: '',
  email: '',
  phone: '',
  dob: '',
  password: '',
  confirmPassword: '',
  terms: false,
};

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { isValid, errors: validationErrors } = validateRegisterForm(form);
    if (!isValid) {
      setErrors(validationErrors);
      toast.error('Please fix the errors before submitting.', 'Validation Error');
      return;
    }

    setLoading(true);
    try {
      const data = await register({
        name: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        dob: form.dob,
        password: form.password,
      });
      if (data.success) {
        sessionStorage.setItem('medifind_first_login_prompt', 'true');
        toast.success('Account created! Please verify your email.', 'Registration Successful');
        navigate('/verify-email', { state: { email: form.email } });
      } else {
        toast.error(data.message || 'Registration failed. Please try again.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong. Please try again.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout">
      {/* Left Panel */}
      <div className="auth-left-panel">
        <div className="auth-left-top">
          <div className="auth-left-logo">
            <div className="auth-left-logo-icon">
              <Heart size={22} color="white" />
            </div>
            <span className="auth-left-logo-text">Medi<span>Find</span></span>
          </div>
          <h1 className="auth-left-title">Create Your User Account</h1>
          <p className="auth-left-subtitle">
            Join MediFind and get easy access to doctors, hospitals and appointments.
          </p>
          <ul className="auth-left-features">
            {FEATURES.map((f, i) => (
              <li key={i}>
                <span className="feature-icon">{f.icon}</span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="auth-illustration-area">
          <AuthIllustration type="user" />
        </div>

        <div className="security-cards">
          <p style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(255,255,255,0.55)', marginBottom: '8px', fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            Secure & Trusted
          </p>
          {SECURITY_CARDS.map((c, i) => (
            <div className="security-card" key={i}>
              <div className="security-card-icon">{c.icon}</div>
              <div className="security-card-content">
                <p>{c.title}</p>
                <p>{c.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div className="auth-right-panel">
        <div className="auth-form-container">
          <div className="auth-card">
            <div className="auth-form-header">
              <AuthHeader isDoctor={false} />
              <h2 className="auth-form-title">User Registration</h2>
              <p className="auth-form-subtitle">Create your account to get started</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              {/* Full Name & Email row */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required" htmlFor="fullName">Full Name</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><User size={16} /></span>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      className={`form-input has-icon-left ${errors.fullName ? 'error' : ''}`}
                      placeholder="Enter your full name"
                      value={form.fullName}
                      onChange={handleChange}
                      autoComplete="name"
                      aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                      aria-invalid={!!errors.fullName}
                    />
                  </div>
                  {errors.fullName && (
                    <p className="form-error" id="fullName-error" role="alert">
                      <AlertCircle size={13} /> {errors.fullName}
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label required" htmlFor="email">Email Address</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Mail size={16} /></span>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      className={`form-input has-icon-left ${errors.email ? 'error' : ''}`}
                      placeholder="Enter your email"
                      value={form.email}
                      onChange={handleChange}
                      autoComplete="email"
                      aria-describedby={errors.email ? 'email-error' : undefined}
                      aria-invalid={!!errors.email}
                    />
                  </div>
                  {errors.email && (
                    <p className="form-error" id="email-error" role="alert">
                      <AlertCircle size={13} /> {errors.email}
                    </p>
                  )}
                </div>
              </div>

              {/* Phone & DOB row */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label required" htmlFor="phone">Phone Number</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Phone size={16} /></span>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      className={`form-input has-icon-left ${errors.phone ? 'error' : ''}`}
                      placeholder="Enter your phone number"
                      value={form.phone}
                      onChange={handleChange}
                      autoComplete="tel"
                      aria-describedby={errors.phone ? 'phone-error' : undefined}
                      aria-invalid={!!errors.phone}
                    />
                  </div>
                  {errors.phone && (
                    <p className="form-error" id="phone-error" role="alert">
                      <AlertCircle size={13} /> {errors.phone}
                    </p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label required" htmlFor="dob">Date of Birth</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><Calendar size={16} /></span>
                    <input
                      id="dob"
                      name="dob"
                      type="date"
                      className={`form-input has-icon-left ${errors.dob ? 'error' : ''}`}
                      value={form.dob}
                      onChange={handleChange}
                      autoComplete="bday"
                      aria-describedby={errors.dob ? 'dob-error' : undefined}
                      aria-invalid={!!errors.dob}
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                  {errors.dob && (
                    <p className="form-error" id="dob-error" role="alert">
                      <AlertCircle size={13} /> {errors.dob}
                    </p>
                  )}
                </div>
              </div>

              {/* Password */}
              <div className="form-group">
                <label className="form-label required" htmlFor="password">Password</label>
                <PasswordInput
                  id="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a password"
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

              {/* Confirm Password */}
              <div className="form-group">
                <label className="form-label required" htmlFor="confirmPassword">Confirm Password</label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  error={!!errors.confirmPassword}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <p className="form-error" role="alert">
                    <AlertCircle size={13} /> {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* Terms */}
              <div className="form-group">
                <label className="form-checkbox-wrapper">
                  <input
                    type="checkbox"
                    name="terms"
                    className="form-checkbox"
                    checked={form.terms}
                    onChange={handleChange}
                    aria-describedby={errors.terms ? 'terms-error' : undefined}
                    aria-invalid={!!errors.terms}
                  />
                  <span className="form-checkbox-label">
                    I agree to the{' '}
                    <Link to="/terms" className="link">Terms & Conditions</Link>
                    {' '}and{' '}
                    <Link to="/privacy" className="link">Privacy Policy</Link>
                  </span>
                </label>
                {errors.terms && (
                  <p className="form-error" id="terms-error" role="alert">
                    <AlertCircle size={13} /> {errors.terms}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={loading}
                disabled={!form.terms || loading}
                size="lg"
              >
                {loading ? 'Creating Account...' : 'Create User Account'}
              </Button>
              <SocialLogin isDoctor={false} />
            </form>

            <div className="auth-bottom-link">
              Already have an account?{' '}
              <Link to="/login">Login</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
