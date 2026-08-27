import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  User, Mail, Phone, Lock, AlertCircle, ShieldCheck,
  Calendar, Stethoscope, Clock, Award
} from 'lucide-react';
import AuthIllustration from '../../components/auth/AuthIllustration';
import AuthHeader from '../../components/auth/AuthHeader';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordStrength from '../../components/auth/PasswordStrength';
import SocialLogin from '../../components/auth/SocialLogin';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  validateFullName, validateEmail, validatePhone,
  validateStrongPassword, validatePasswordMatch
} from '../../utils/validation';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';

const FEATURES = [
  { icon: <Stethoscope size={16} />, text: 'Manage Patient Appointments' },
  { icon: <Calendar size={16} />, text: 'Custom Schedule & Working Hours' },
  { icon: <Award size={16} />, text: 'Verified Doctor Profile & Badge' },
  { icon: <Clock size={16} />, text: 'Consultation & Video Telehealth' },
];

const SECURITY_CARDS = [
  { icon: <ShieldCheck size={18} />, title: 'Doctor Console', desc: 'Manage your clinical practice' },
  { icon: <Lock size={18} />, title: 'Credential Verification', desc: 'Secure medical license validation' },
  { icon: <Award size={18} />, title: 'Patient Reach', desc: 'Connect with patients across India' },
];


const initialState = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  terms: false,
};

const DoctorRegister = () => {
  const navigate = useNavigate();
  const { registerDoctor } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validate = () => {
    const errs = {};
    errs.fullName = validateFullName(form.fullName);
    errs.email = validateEmail(form.email);
    errs.phone = validatePhone(form.phone);
    errs.password = validateStrongPassword(form.password);
    errs.confirmPassword = validatePasswordMatch(form.password, form.confirmPassword);
    if (!form.terms) errs.terms = 'You must accept the Terms & Conditions.';
    Object.keys(errs).forEach((k) => { if (!errs[k]) delete errs[k]; });
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Please fix the errors before submitting.', 'Validation Error');
      return;
    }

    setLoading(true);
    try {
      const data = await registerDoctor({
        name: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        role: 'Doctor',
      });
      if (data.success) {
        toast.success('Doctor account created! Please verify your email.', 'Success');
        navigate('/verify-email', { state: { email: form.email, isDoctor: true } });
      } else {
        toast.error(data.message || 'Registration failed.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout doctor-mode">
      {/* Left Panel - Doctor Dark Theme */}
      <div className="auth-left-panel Doctor-panel">
        <div className="auth-left-top">
          <div className="auth-left-logo">
            <div className="auth-left-logo-icon" style={{ background: 'rgba(22,163,74,0.25)', border: '1px solid rgba(22,163,74,0.4)' }}>
              <ShieldCheck size={22} color="#4ADE80" />
            </div>
            <span className="auth-left-logo-text">Medi<span>Find</span></span>
          </div>
          <h1 className="auth-left-title">Join as a Doctor</h1>
          <p className="auth-left-subtitle">
            Create your doctor profile, set up your clinic consultation slots, and start accepting patient appointments.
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
          <AuthIllustration type="Doctor" />
        </div>

        <div className="security-cards">
          {SECURITY_CARDS.map((c, i) => (
            <div className="security-card" key={i} style={{ borderColor: 'rgba(22,163,74,0.2)' }}>
              <div className="security-card-icon" style={{ background: 'rgba(22,163,74,0.15)' }}>{c.icon}</div>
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
              <AuthHeader isDoctor={true} />
              <h2 className="auth-form-title">Doctor Registration</h2>
              <p className="auth-form-subtitle">Create your verified physician account</p>
            </div>


            <form onSubmit={handleSubmit} noValidate>
              {/* Full Name & Email */}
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
                      aria-invalid={!!errors.fullName}
                    />
                  </div>
                  {errors.fullName && (
                    <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.fullName}</p>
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
                      aria-invalid={!!errors.email}
                    />
                  </div>
                  {errors.email && (
                    <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.email}</p>
                  )}
                </div>
              </div>

              {/* Phone & Role */}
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
                      aria-invalid={!!errors.phone}
                    />
                  </div>
                  {errors.phone && (
                    <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.phone}</p>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="role">Role</label>
                  <div className="input-wrapper">
                    <span className="input-icon"><ShieldCheck size={16} /></span>
                    <input
                      id="role"
                      name="role"
                      type="text"
                      className="form-input has-icon-left"
                      value="Doctor"
                      readOnly
                      disabled
                      aria-label="Role: Doctor (fixed)"
                      style={{ background: '#F0FDF4', color: '#15803D', fontWeight: 600 }}
                    />
                  </div>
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
                  isDoctor={true}
                  autoComplete="new-password"
                />
                <PasswordStrength password={form.password} isDoctor />
                {errors.password && (
                  <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.password}</p>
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
                  isDoctor={true}
                  autoComplete="new-password"
                />
                {errors.confirmPassword && (
                  <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.confirmPassword}</p>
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
                    aria-invalid={!!errors.terms}
                    style={{ accentColor: 'var(--color-green)' }}
                  />
                  <span className="form-checkbox-label">
                    I agree to the{' '}
                    <Link to="/terms" className="link" style={{ color: 'var(--color-green)' }}>Terms & Conditions</Link>
                    {' '}and{' '}
                    <Link to="/privacy" className="link" style={{ color: 'var(--color-green)' }}>Privacy Policy</Link>
                  </span>
                </label>
                {errors.terms && (
                  <p className="form-error" role="alert"><AlertCircle size={13} /> {errors.terms}</p>
                )}
              </div>

              <Button
                type="submit"
                variant="Doctor"
                fullWidth
                loading={loading}
                disabled={!form.terms || loading}
                size="lg"
              >
                {loading ? 'Creating Account...' : 'Create Doctor Account'}
              </Button>
              <SocialLogin isDoctor={true} />
            </form>

            <div className="auth-bottom-link Doctor">
              Already have an account?{' '}
              <Link to="/login">Login</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorRegister;
