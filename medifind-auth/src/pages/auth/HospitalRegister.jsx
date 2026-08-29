import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Mail,
  Phone,
  Lock,
  AlertCircle,
  ShieldCheck,
  MapPin,
  FileText,
  UploadCloud,
  Crosshair,
  CheckCircle2,
  X,
  Stethoscope,
  BedDouble,
  Activity,
  Award,
  Globe,
  Sparkles,
  ArrowRight,
  HelpCircle,
  Compass,
  ArrowLeft,
} from 'lucide-react';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordStrength from '../../components/auth/PasswordStrength';
import Button from '../../components/common/Button';
import MapAddressPicker from '../../components/common/MapAddressPicker';
import FloatingMedicalBackground from '../../components/hospital/FloatingMedicalBackground';
import AIChatButton from '../../components/ai/AIChatButton';
import AIChatWindow from '../../components/ai/AIChatWindow';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  validateEmail,
  validatePhone,
  validateStrongPassword,
  validatePasswordMatch,
} from '../../utils/validation';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';
import './HospitalRegister.css';

const HOSPITAL_TYPES = [
  'General Hospital',
  'Multispeciality Hospital',
  'Super Speciality Hospital',
  'Emergency & Trauma Center',
  'Maternity & Children Hospital',
  'Eye Care Hospital',
  'Orthopedic Center',
  'Cardiology Institute',
  'Cancer Center',
  'Community Health Center',
  'Private Clinic & Nursing Home',
];

const TRUST_BADGES = [
  {
    icon: <ShieldCheck size={20} color="#0284C7" />,
    title: 'Accreditation Review',
    desc: 'Verified by health department administrators before public listing',
  },
  {
    icon: <Lock size={20} color="#10B981" />,
    title: 'Enterprise Encryption',
    desc: 'HIPAA compliant end-to-end encrypted hospital dashboard',
  },
  {
    icon: <Award size={20} color="#F59E0B" />,
    title: 'Verified Partner Badge',
    desc: 'Instantly build patient trust across national healthcare searches',
  },
];

const initialForm = {
  hospitalName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  hospitalType: 'General Hospital',
  registrationNumber: '',
  governmentRegistrationId: '',
  fullAddress: '',
  city: '',
  state: '',
  pinCode: '',
  country: 'India',
  latitude: '',
  longitude: '',
  emergencyService: true,
  numberOfDoctors: '',
  numberOfBeds: '',
  terms: false,
};

const HospitalRegister = () => {
  const navigate = useNavigate();
  const { registerHospital } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef(null);
  const formCardRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [documentFile, setDocumentFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // AI Chat Assistant State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // 3D Card Perspective Tilt
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const handleCardMouseMove = (e) => {
    if (prefersReducedMotion || !formCardRef.current) return;
    // Only apply subtle tilt if screen is wider than mobile
    if (window.innerWidth < 768) return;

    const rect = formCardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    // Constrain to maximum ~2.0 degrees
    const rX = -((y - centerY) / centerY) * 1.8;
    const rY = ((x - centerX) / centerX) * 1.8;

    setRotateX(rX);
    setRotateY(rY);

    const glareX = (x / rect.width) * 100;
    const glareY = (y / rect.height) * 100;
    setGlare({ x: glareX, y: glareY, opacity: 0.12 });
  };

  const handleCardMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlare({ x: 50, y: 50, opacity: 0 });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Only PDF, JPEG, and PNG files are allowed for verification documents.', 'Invalid File');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File size cannot exceed 15MB.', 'File Too Large');
      return;
    }
    setDocumentFile(file);
    if (errors.document) setErrors((prev) => ({ ...prev, document: '' }));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.', 'Location Error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((prev) => ({
          ...prev,
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
        }));
        setLocating(false);
        toast.success('Hospital coordinates detected successfully!', 'Location Updated');
      },
      (err) => {
        setLocating(false);
        toast.error('Unable to retrieve location. Please enter coordinates manually.', 'Location Error');
      },
      { timeout: 10000 }
    );
  };

  const handleMapLocationSelect = (loc) => {
    setForm((prev) => ({
      ...prev,
      fullAddress: loc.fullAddress || loc.address || prev.fullAddress,
      city: loc.city || prev.city,
      state: loc.state || prev.state,
      pinCode: loc.pinCode || prev.pinCode,
      latitude: String(loc.lat),
      longitude: String(loc.lng),
    }));
  };

  const validate = () => {
    const errs = {};
    if (!form.hospitalName.trim() || form.hospitalName.trim().length < 2) {
      errs.hospitalName = 'Please enter official hospital name (min 2 characters).';
    }
    const emailErr = validateEmail(form.email);
    if (emailErr) errs.email = emailErr;

    const phoneErr = validatePhone(form.phone);
    if (phoneErr) errs.phone = phoneErr;

    const pwErr = validateStrongPassword(form.password);
    if (pwErr) errs.password = pwErr;

    const matchErr = validatePasswordMatch(form.password, form.confirmPassword);
    if (matchErr) errs.confirmPassword = matchErr;

    if (!form.registrationNumber.trim()) {
      errs.registrationNumber = 'Registration or clinical license number is required.';
    }
    if (!form.fullAddress.trim()) {
      errs.fullAddress = 'Street address is required.';
    }
    if (!form.city.trim()) {
      errs.city = 'City name is required.';
    }
    if (!form.state.trim()) {
      errs.state = 'State name is required.';
    }
    if (!form.pinCode.trim()) {
      errs.pinCode = 'Valid postal PIN code is required.';
    }
    if (!form.terms) {
      errs.terms = 'Please accept the terms and healthcare compliance declaration.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Please complete all required fields correctly before proceeding.', 'Form Incomplete');

      // Auto-scroll to first error
      const firstErrorKey = Object.keys(errs)[0];
      const errorEl = document.getElementById(firstErrorKey);
      if (errorEl) {
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        errorEl.focus();
      }
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('hospitalName', form.hospitalName.trim());
      formData.append('email', form.email.trim().toLowerCase());
      formData.append('phone', form.phone.trim());
      formData.append('password', form.password);
      formData.append('hospitalType', form.hospitalType);
      formData.append('registrationNumber', form.registrationNumber.trim());
      formData.append('governmentRegistrationId', form.governmentRegistrationId.trim());
      formData.append('fullAddress', form.fullAddress.trim());
      formData.append('city', form.city.trim());
      formData.append('state', form.state.trim());
      formData.append('pinCode', form.pinCode.trim());
      formData.append('country', form.country.trim());
      formData.append('latitude', form.latitude || '0');
      formData.append('longitude', form.longitude || '0');
      formData.append('emergencyService', form.emergencyService);
      formData.append('numberOfDoctors', form.numberOfDoctors || '0');
      formData.append('numberOfBeds', form.numberOfBeds || '0');

      if (documentFile) {
        formData.append('verificationDocument', documentFile);
      }

      const data = await registerHospital(formData);
      if (data && data.success) {
        toast.success('Hospital registered! Please verify your official email address.', 'Registration Successful');
        navigate('/hospital/verify-email', {
          state: {
            email: form.email.trim().toLowerCase(),
            hospitalName: form.hospitalName.trim(),
            isHospital: true,
          },
        });
      } else {
        toast.error(data.message || 'Registration could not be completed.', 'Registration Failed');
      }
    } catch (err) {
      toast.error(err.message || 'An unexpected error occurred during submission.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hosp-reg-page">
      {/* ── 1. STICKY MODERN NAVBAR ── */}
      <header className="hosp-reg-nav">
        <div className="hosp-reg-nav-inner">
          <Link to="/" className="hosp-reg-brand">
            <div className="hosp-reg-brand-icon">
              <Building2 size={22} />
              <span className="brand-pulse-dot" />
            </div>
            <div className="hosp-reg-brand-text">
              <h2>MediFind <span className="brand-subtext">Hospitals</span></h2>
              <small>Healthcare Partner Registration Portal</small>
            </div>
          </Link>

          <div className="hosp-reg-nav-links">
            <Link to="/hospitals" className="nav-text-link">
              <Building2 size={15} /> Find Hospitals
            </Link>
            <Link to="/dashboard" className="nav-text-link">
              <Compass size={15} /> Find Doctors
            </Link>
          </div>

          <div className="hosp-reg-nav-auth">
            <span className="auth-hint-text">Already registered?</span>
            <Link to="/login" className="nav-login-btn">
              Sign In
            </Link>
          </div>
        </div>
      </header>

      {/* ── 2. PAGE HERO BANNER ── */}
      <section className="hosp-reg-hero">
        <FloatingMedicalBackground />

        <div className="hosp-reg-hero-content">
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <span className="hero-pill-tag">
              <Sparkles size={13} />
              <span>Official Healthcare Facility Onboarding</span>
            </span>
          </motion.div>

          <motion.h1
            className="hero-main-title"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            Register Your Hospital
          </motion.h1>

          <motion.p
            className="hero-main-subtitle"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            Enter your facility details and credentials to join the verified national healthcare network, broadcast live bed capacity, and receive patient appointments.
          </motion.p>

          {/* 3-Step Progress Indicator */}
          <motion.div
            className="reg-stepper-bar"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.2 }}
          >
            <div className="step-item active">
              <div className="step-circle">1</div>
              <span>Identity & Account</span>
            </div>
            <div className="step-divider" />
            <div className="step-item active">
              <div className="step-circle">2</div>
              <span>Capacity & Location</span>
            </div>
            <div className="step-divider" />
            <div className="step-item active">
              <div className="step-circle">3</div>
              <span>License & Review</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── 3. MAIN FORM SECTION ── */}
      <main className="hosp-reg-main">
        <motion.div
          ref={formCardRef}
          className="hosp-reg-form-card"
          onMouseMove={handleCardMouseMove}
          onMouseLeave={handleCardMouseLeave}
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          style={{
            transform: prefersReducedMotion
              ? 'none'
              : `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`,
          }}
        >
          {/* Subtle Dynamic Glare Overlay */}
          {!prefersReducedMotion && (
            <div
              className="hosp-form-glare"
              style={{
                background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255, 255, 255, 0.5) 0%, transparent 60%)`,
                opacity: glare.opacity,
              }}
            />
          )}

          {/* Form Header */}
          <div className="form-card-intro">
            <div className="intro-badge">
              <Building2 size={16} />
              <span>Hospital Information Form</span>
            </div>
            <h2>Facility Details & Administrator Setup</h2>
            <p>
              Please complete all required fields marked with <span className="required-star">*</span>. Your registration will be reviewed by administrators for national verification.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="reg-actual-form">
            {/* ── SECTION 1: Identity & Credentials ── */}
            <div className="reg-form-section">
              <div className="section-head">
                <div className="section-icon-box">
                  <Building2 size={18} />
                </div>
                <div>
                  <h3>1. Hospital Identity & Account Credentials</h3>
                  <small>Basic information and login credentials for hospital administrators</small>
                </div>
              </div>

              <div className="form-grid-2">
                {/* Hospital Name */}
                <div className="field-group full-width">
                  <label htmlFor="hospitalName" className="reg-label">
                    Hospital Official Name <span className="required-star">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <Building2 size={18} className="field-icon" />
                    <input
                      id="hospitalName"
                      name="hospitalName"
                      type="text"
                      className={`reg-input ${errors.hospitalName ? 'has-error' : ''}`}
                      placeholder="e.g. Apollo Multi-Speciality Hospital"
                      value={form.hospitalName}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.hospitalName && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.hospitalName}
                    </p>
                  )}
                </div>

                {/* Official Email */}
                <div className="field-group">
                  <label htmlFor="email" className="reg-label">
                    Official Email Address <span className="required-star">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <Mail size={18} className="field-icon" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      className={`reg-input ${errors.email ? 'has-error' : ''}`}
                      placeholder="contact@hospital.org"
                      value={form.email}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.email && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.email}
                    </p>
                  )}
                </div>

                {/* Contact Phone */}
                <div className="field-group">
                  <label htmlFor="phone" className="reg-label">
                    Contact Phone / Helpline <span className="required-star">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <Phone size={18} className="field-icon" />
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      className={`reg-input ${errors.phone ? 'has-error' : ''}`}
                      placeholder="+91 98765 43210"
                      value={form.phone}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.phone && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.phone}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div className="field-group">
                  <label htmlFor="password" className="reg-label">
                    Administrator Password <span className="required-star">*</span>
                  </label>
                  <PasswordInput
                    id="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Create secure password"
                    error={!!errors.password}
                  />
                  <PasswordStrength password={form.password} />
                  {errors.password && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.password}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div className="field-group">
                  <label htmlFor="confirmPassword" className="reg-label">
                    Confirm Password <span className="required-star">*</span>
                  </label>
                  <PasswordInput
                    id="confirmPassword"
                    name="confirmPassword"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    error={!!errors.confirmPassword}
                  />
                  {errors.confirmPassword && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* ── SECTION 2: Category & Capacity ── */}
            <div className="reg-form-section">
              <div className="section-head">
                <div className="section-icon-box teal">
                  <BedDouble size={18} />
                </div>
                <div>
                  <h3>2. Classification & Facility Capacity</h3>
                  <small>Facility categorization, live beds tracking, and emergency trauma coverage</small>
                </div>
              </div>

              <div className="form-grid-2">
                {/* Hospital Type */}
                <div className="field-group">
                  <label htmlFor="hospitalType" className="reg-label">
                    Hospital Classification / Type <span className="required-star">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <select
                      id="hospitalType"
                      name="hospitalType"
                      className="reg-select"
                      value={form.hospitalType}
                      onChange={handleChange}
                    >
                      {HOSPITAL_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Medical License / Reg No */}
                <div className="field-group">
                  <label htmlFor="registrationNumber" className="reg-label">
                    Medical Registration / License No. <span className="required-star">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <ShieldCheck size={18} className="field-icon" />
                    <input
                      id="registrationNumber"
                      name="registrationNumber"
                      type="text"
                      className={`reg-input ${errors.registrationNumber ? 'has-error' : ''}`}
                      placeholder="e.g. MED-WB-2024-8849"
                      value={form.registrationNumber}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.registrationNumber && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.registrationNumber}
                    </p>
                  )}
                </div>

                {/* Beds */}
                <div className="field-group">
                  <label htmlFor="numberOfBeds" className="reg-label">
                    Total Bed Capacity
                  </label>
                  <div className="reg-input-wrap">
                    <BedDouble size={18} className="field-icon" />
                    <input
                      id="numberOfBeds"
                      name="numberOfBeds"
                      type="number"
                      min="0"
                      className="reg-input"
                      placeholder="e.g. 250"
                      value={form.numberOfBeds}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                {/* Doctors */}
                <div className="field-group">
                  <label htmlFor="numberOfDoctors" className="reg-label">
                    Total Doctors on Staff
                  </label>
                  <div className="reg-input-wrap">
                    <Stethoscope size={18} className="field-icon" />
                    <input
                      id="numberOfDoctors"
                      name="numberOfDoctors"
                      type="number"
                      min="0"
                      className="reg-input"
                      placeholder="e.g. 45"
                      value={form.numberOfDoctors}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                {/* Government Registration ID */}
                <div className="field-group full-width">
                  <label htmlFor="governmentRegistrationId" className="reg-label">
                    Government / NABH / ISO Accreditation ID (Optional)
                  </label>
                  <div className="reg-input-wrap">
                    <Award size={18} className="field-icon" />
                    <input
                      id="governmentRegistrationId"
                      name="governmentRegistrationId"
                      type="text"
                      className="reg-input"
                      placeholder="e.g. NABH-HOSP-9902"
                      value={form.governmentRegistrationId}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                {/* 24/7 Emergency Toggle Switch */}
                <div className="field-group full-width">
                  <div
                    className="reg-toggle-card"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, emergencyService: !prev.emergencyService }))
                    }
                  >
                    <div className="toggle-info">
                      <div className="toggle-title">
                        <Activity size={16} color={form.emergencyService ? '#DC2626' : '#64748B'} />
                        <span>24/7 Emergency & Trauma Support Ready</span>
                      </div>
                      <p className="toggle-desc">
                        Enables high-priority emergency visibility in SOS ambulance locator and search filters.
                      </p>
                    </div>
                    <div className={`reg-custom-switch ${form.emergencyService ? 'on' : ''}`}>
                      <div className="switch-knob" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ── SECTION 3: Address & Location ── */}
            <div className="reg-form-section">
              <div className="section-head">
                <div className="section-icon-box blue">
                  <MapPin size={18} />
                </div>
                <div>
                  <h3>3. Location & Geolocation Mapping</h3>
                  <small>Accurate geospatial details help nearby patients discover your facility</small>
                </div>
              </div>

              <div className="form-grid-2">
                {/* Full Address */}
                <div className="field-group full-width">
                  <label htmlFor="fullAddress" className="reg-label">
                    Full Street Address <span className="required-star">*</span>
                  </label>
                  <div className="reg-input-wrap">
                    <MapPin size={18} className="field-icon" />
                    <input
                      id="fullAddress"
                      name="fullAddress"
                      type="text"
                      className={`reg-input ${errors.fullAddress ? 'has-error' : ''}`}
                      placeholder="e.g. 58 Canal Circular Road, Sector V, Salt Lake"
                      value={form.fullAddress}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.fullAddress && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.fullAddress}
                    </p>
                  )}
                </div>

                {/* City */}
                <div className="field-group">
                  <label htmlFor="city" className="reg-label">
                    City <span className="required-star">*</span>
                  </label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    className={`reg-input-plain ${errors.city ? 'has-error' : ''}`}
                    placeholder="e.g. Kolkata"
                    value={form.city}
                    onChange={handleChange}
                  />
                  {errors.city && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.city}
                    </p>
                  )}
                </div>

                {/* State */}
                <div className="field-group">
                  <label htmlFor="state" className="reg-label">
                    State <span className="required-star">*</span>
                  </label>
                  <input
                    id="state"
                    name="state"
                    type="text"
                    className={`reg-input-plain ${errors.state ? 'has-error' : ''}`}
                    placeholder="e.g. West Bengal"
                    value={form.state}
                    onChange={handleChange}
                  />
                  {errors.state && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.state}
                    </p>
                  )}
                </div>

                {/* PIN Code */}
                <div className="field-group">
                  <label htmlFor="pinCode" className="reg-label">
                    PIN Code <span className="required-star">*</span>
                  </label>
                  <input
                    id="pinCode"
                    name="pinCode"
                    type="text"
                    className={`reg-input-plain ${errors.pinCode ? 'has-error' : ''}`}
                    placeholder="e.g. 700054"
                    value={form.pinCode}
                    onChange={handleChange}
                  />
                  {errors.pinCode && (
                    <p className="reg-field-error" role="alert">
                      <AlertCircle size={13} /> {errors.pinCode}
                    </p>
                  )}
                </div>

                {/* GPS Locator Button */}
                <div className="field-group">
                  <label className="reg-label">GPS Geolocation Coordinates</label>
                  <button
                    type="button"
                    className="reg-gps-btn"
                    onClick={handleDetectLocation}
                    disabled={locating}
                  >
                    <Crosshair size={15} className={locating ? 'animate-spin' : ''} />
                    <span>{locating ? 'Detecting Coordinates...' : 'Auto-Detect Current GPS Coordinates'}</span>
                  </button>
                </div>

                {/* Latitude */}
                <div className="field-group">
                  <label htmlFor="latitude" className="reg-label">Latitude</label>
                  <input
                    id="latitude"
                    name="latitude"
                    type="text"
                    className="reg-input-plain"
                    placeholder="e.g. 22.5726"
                    value={form.latitude}
                    onChange={handleChange}
                  />
                </div>

                {/* Longitude */}
                <div className="field-group">
                  <label htmlFor="longitude" className="reg-label">Longitude</label>
                  <input
                    id="longitude"
                    name="longitude"
                    type="text"
                    className="reg-input-plain"
                    placeholder="e.g. 88.3639"
                    value={form.longitude}
                    onChange={handleChange}
                  />
                </div>

                {/* Interactive Map Address Selector */}
                <div style={{ gridColumn: '1 / -1', marginTop: '6px' }}>
                  <MapAddressPicker
                    initialLat={form.latitude}
                    initialLng={form.longitude}
                    initialAddress={form.fullAddress || form.city}
                    onSelectLocation={handleMapLocationSelect}
                    label="Click or Drag on Map to Pinpoint Hospital Address"
                    pinColor="#dc2626"
                    pinEmoji="🏥"
                    height="260px"
                  />
                </div>
              </div>
            </div>

            {/* ── SECTION 4: License & Document Upload ── */}
            <div className="reg-form-section">
              <div className="section-head">
                <div className="section-icon-box green">
                  <FileText size={18} />
                </div>
                <div>
                  <h3>4. Verification Documents</h3>
                  <small>Attach hospital clinical license, registration proof, or NABH certificates</small>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelect(e.target.files[0]);
                  }
                }}
              />

              {!documentFile ? (
                <div
                  className={`reg-upload-area ${dragOver ? 'drag-over' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="upload-circle-icon">
                    <UploadCloud size={24} />
                  </div>
                  <div className="upload-main-text">
                    Click to browse or drag & drop hospital license document
                  </div>
                  <div className="upload-hint-text">
                    Supported formats: PDF, PNG, JPG, JPEG (Maximum 15MB)
                  </div>
                </div>
              ) : (
                <div className="reg-uploaded-file-card">
                  <div className="file-icon-left">
                    <CheckCircle2 size={24} color="#10B981" />
                  </div>
                  <div className="file-details">
                    <div className="file-name">{documentFile.name}</div>
                    <div className="file-meta">
                      {(documentFile.size / (1024 * 1024)).toFixed(2)} MB • Verification Document Ready
                    </div>
                  </div>
                  <button
                    type="button"
                    className="file-remove-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDocumentFile(null);
                    }}
                    title="Remove document"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>

            {/* ── SECTION 5: Terms & Declaration ── */}
            <div className="reg-terms-block">
              <label className="reg-checkbox-label">
                <input
                  type="checkbox"
                  name="terms"
                  checked={form.terms}
                  onChange={handleChange}
                  className="reg-custom-checkbox"
                />
                <span className="checkbox-text">
                  I certify that the information provided, medical registration details, and hospital credentials are authentic and comply with Clinical Establishments Act regulations. I agree to the{' '}
                  <Link to="/terms" className="legal-link" target="_blank">
                    Terms of Service
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="legal-link" target="_blank">
                    Healthcare Privacy Policies
                  </Link>
                  . <span className="required-star">*</span>
                </span>
              </label>
              {errors.terms && (
                <p className="reg-field-error" role="alert" style={{ marginTop: '8px' }}>
                  <AlertCircle size={13} /> {errors.terms}
                </p>
              )}
            </div>

            {/* ── SUBMIT ACTION BUTTON ── */}
            <div className="reg-submit-wrap">
              <motion.button
                type="submit"
                className="reg-primary-submit-btn"
                disabled={!form.terms || loading}
                whileHover={{ scale: form.terms && !loading ? 1.02 : 1 }}
                whileTap={{ scale: form.terms && !loading ? 0.98 : 1 }}
              >
                {loading ? (
                  <>
                    <span className="spinner-loader" />
                    <span>Submitting Registration...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Hospital Registration</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>

        {/* ── 4. TRUST & SECURITY CARDS ── */}
        <div className="hosp-reg-trust-grid">
          {TRUST_BADGES.map((badge, idx) => (
            <div key={idx} className="trust-card">
              <div className="trust-icon-box">{badge.icon}</div>
              <div>
                <h4>{badge.title}</h4>
                <p>{badge.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* ── 5. FLOATING AI ASSISTANT ── */}
      <AIChatButton
        isOpen={isChatOpen}
        toggleChat={() => {
          setIsChatOpen(!isChatOpen);
          if (!isChatOpen) setUnreadCount(0);
        }}
        unreadCount={unreadCount}
      />
      <AIChatWindow
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onNavigateToEmergency={() => {
          navigate('/hospitals');
          setIsChatOpen(false);
        }}
      />

      {/* ── 6. CLEAN MODERN FOOTER ── */}
      <footer className="hosp-reg-footer">
        <div className="footer-inner">
          <div className="footer-col brand-col">
            <div className="footer-brand">
              <Building2 size={20} color="#38BDF8" />
              <span>MediFind Network</span>
            </div>
            <p className="footer-desc">
              National Digital Healthcare Platform supporting verified hospital registrations, patient discovery, live bed tracking, and 24/7 trauma triage.
            </p>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul className="footer-links-list">
              <li><Link to="/hospitals">Hospital Directory</Link></li>
              <li><Link to="/dashboard">Doctor Appointments</Link></li>
              <li><Link to="/login">Hospital Portal Login</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Healthcare Services</h4>
            <ul className="footer-links-list">
              <li><Link to="/hospitals">Emergency Units</Link></li>
              <li><Link to="/hospitals">Bed Tracking</Link></li>
              <li><Link to="/dashboard">Consultation</Link></li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>Support & Emergency</h4>
            <ul className="footer-links-list">
              <li>📞 National Hotline: 112</li>
              <li>🚑 Ambulance Dispatch: 108</li>
              <li>📧 partner-support@medifind.com</li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          © 2026 MediFind Healthcare Platform. All Rights Reserved. HIPAA & Clinical Establishment Compliance Verified.
        </div>
      </footer>
    </div>
  );
};

export default HospitalRegister;
