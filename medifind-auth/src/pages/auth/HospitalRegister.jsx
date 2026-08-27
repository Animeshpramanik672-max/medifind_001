import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
} from 'lucide-react';
import PasswordInput from '../../components/auth/PasswordInput';
import PasswordStrength from '../../components/auth/PasswordStrength';
import Button from '../../components/common/Button';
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

const HOSPITAL_FEATURES = [
  { icon: <Building2 size={16} />, text: 'Dedicated Hospital Console' },
  { icon: <Activity size={16} />, text: 'Live Emergency & Bed Management' },
  { icon: <Stethoscope size={16} />, text: 'Doctor Staff Association & Schedules' },
  { icon: <Globe size={16} />, text: 'Geospatial Patient Discovery & Maps' },
];

const SECURITY_CARDS = [
  {
    icon: <ShieldCheck size={18} />,
    title: 'Accreditation Review',
    desc: 'Admin verified medical compliance',
  },
  {
    icon: <Lock size={18} />,
    title: 'Enterprise Security',
    desc: 'Encrypted healthcare data management',
  },
  {
    icon: <Award size={18} />,
    title: 'Verified Hospital Badge',
    desc: 'Instantly build trust with patients',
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

  const [form, setForm] = useState(initialForm);
  const [documentFile, setDocumentFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [dragOver, setDragOver] = useState(false);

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

  const validate = () => {
    const errs = {};
    if (!form.hospitalName.trim() || form.hospitalName.trim().length < 2) {
      errs.hospitalName = 'Hospital name must be at least 2 characters.';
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
      errs.registrationNumber = 'Registration/License number is required.';
    }
    if (!form.fullAddress.trim()) {
      errs.fullAddress = 'Address is required.';
    }
    if (!form.city.trim()) {
      errs.city = 'City is required.';
    }
    if (!form.state.trim()) {
      errs.state = 'State is required.';
    }
    if (!form.pinCode.trim()) {
      errs.pinCode = 'PIN code is required.';
    }
    if (!form.terms) {
      errs.terms = 'You must accept the MediFind Terms & Healthcare Regulations.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast.error('Please fix the highlighted errors before submitting.', 'Validation Error');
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
      if (data.success) {
        toast.success('Hospital registered! Please verify your official email.', 'Registration Successful');
        navigate('/hospital/verify-email', {
          state: {
            email: form.email.trim().toLowerCase(),
            hospitalName: form.hospitalName.trim(),
            isHospital: true,
          },
        });
      } else {
        toast.error(data.message || 'Registration failed.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong during registration.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout hospital-mode">
      {/* Left Panel - Hospital Professional Blue Gradient */}
      <div className="auth-left-panel hospital-panel">
        <div className="auth-left-top">
          <div className="auth-left-logo">
            <div
              className="auth-left-logo-icon"
              style={{
                background: 'rgba(14, 165, 233, 0.25)',
                border: '1px solid rgba(14, 165, 233, 0.4)',
              }}
            >
              <Building2 size={22} color="#38BDF8" />
            </div>
            <span className="auth-left-logo-text">
              Medi<span>Find</span>
            </span>
          </div>
          <h1 className="auth-left-title">Register Your Hospital</h1>
          <p className="auth-left-subtitle">
            Join the national MediFind Healthcare Network to reach patients, manage bed capacities, and broadcast emergency services.
          </p>
          <ul className="auth-left-features">
            {HOSPITAL_FEATURES.map((f, i) => (
              <li key={i}>
                <span className="feature-icon" style={{ background: 'rgba(14, 165, 233, 0.2)' }}>
                  {f.icon}
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="security-cards">
          {SECURITY_CARDS.map((c, i) => (
            <div className="security-card" key={i} style={{ borderColor: 'rgba(14, 165, 233, 0.25)' }}>
              <div
                className="security-card-icon"
                style={{ background: 'rgba(14, 165, 233, 0.15)', color: '#38BDF8' }}
              >
                {c.icon}
              </div>
              <div className="security-card-content">
                <p style={{ color: '#F0F9FF' }}>{c.title}</p>
                <p style={{ color: '#BAE6FD' }}>{c.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel - Form Container */}
      <div className="auth-right-panel" style={{ maxWidth: '820px', padding: '32px 24px' }}>
        <div className="auth-form-container" style={{ maxWidth: '750px' }}>
          <div className="auth-card" style={{ padding: '32px' }}>
            <div className="auth-form-header" style={{ marginBottom: '24px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: '#E0F2FE',
                  color: '#0369A1',
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  marginBottom: '8px',
                }}
              >
                <Building2 size={13} /> Hospital Registration
              </span>
              <h2 className="auth-form-title">Hospital Partner Onboarding</h2>
              <p className="auth-form-subtitle">
                Complete your hospital profile for administrative credential review
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              {/* ── SECTION 1: Identity & Credentials ── */}
              <div className="hospital-section-card">
                <div className="hospital-section-title">
                  <span className="hospital-section-icon">
                    <Building2 size={16} />
                  </span>
                  <span>1. Hospital Identity & Account Credentials</span>
                </div>

                <div className="form-group">
                  <label className="form-label required" htmlFor="hospitalName">
                    Hospital Official Name
                  </label>
                  <div className="input-wrapper">
                    <span className="input-icon">
                      <Building2 size={16} />
                    </span>
                    <input
                      id="hospitalName"
                      name="hospitalName"
                      type="text"
                      className={`form-input has-icon-left ${errors.hospitalName ? 'error' : ''}`}
                      placeholder="e.g. Apollo Multi-Speciality Hospital"
                      value={form.hospitalName}
                      onChange={handleChange}
                    />
                  </div>
                  {errors.hospitalName && (
                    <p className="form-error" role="alert">
                      <AlertCircle size={13} /> {errors.hospitalName}
                    </p>
                  )}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required" htmlFor="email">
                      Official Email Address
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">
                        <Mail size={16} />
                      </span>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        className={`form-input has-icon-left ${errors.email ? 'error' : ''}`}
                        placeholder="contact@hospital.org"
                        value={form.email}
                        onChange={handleChange}
                      />
                    </div>
                    {errors.email && (
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.email}
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label required" htmlFor="phone">
                      Contact Phone / Helpline
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">
                        <Phone size={16} />
                      </span>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        className={`form-input has-icon-left ${errors.phone ? 'error' : ''}`}
                        placeholder="+91 98765 43210"
                        value={form.phone}
                        onChange={handleChange}
                      />
                    </div>
                    {errors.phone && (
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required" htmlFor="password">
                      Account Password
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
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.password}
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label required" htmlFor="confirmPassword">
                      Confirm Password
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
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.confirmPassword}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* ── SECTION 2: Licensing & Type ── */}
              <div className="hospital-section-card">
                <div className="hospital-section-title">
                  <span className="hospital-section-icon">
                    <ShieldCheck size={16} />
                  </span>
                  <span>2. Hospital Category & Accreditation</span>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required" htmlFor="hospitalType">
                      Hospital Classification / Type
                    </label>
                    <select
                      id="hospitalType"
                      name="hospitalType"
                      className="form-input"
                      value={form.hospitalType}
                      onChange={handleChange}
                      style={{ cursor: 'pointer' }}
                    >
                      {HOSPITAL_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label required" htmlFor="registrationNumber">
                      Medical Registration / License No.
                    </label>
                    <input
                      id="registrationNumber"
                      name="registrationNumber"
                      type="text"
                      className={`form-input ${errors.registrationNumber ? 'error' : ''}`}
                      placeholder="e.g. MED-WB-2024-8849"
                      value={form.registrationNumber}
                      onChange={handleChange}
                    />
                    {errors.registrationNumber && (
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.registrationNumber}
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="governmentRegistrationId">
                    Government / NABH / ISO Registration ID (Optional)
                  </label>
                  <input
                    id="governmentRegistrationId"
                    name="governmentRegistrationId"
                    type="text"
                    className="form-input"
                    placeholder="e.g. NABH-HOSP-9902"
                    value={form.governmentRegistrationId}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {/* ── SECTION 3: Capacity & Emergency ── */}
              <div className="hospital-section-card">
                <div className="hospital-section-title">
                  <span className="hospital-section-icon">
                    <BedDouble size={16} />
                  </span>
                  <span>3. Capacity & Emergency Services</span>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="numberOfBeds">
                      Total Bed Capacity
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">
                        <BedDouble size={16} />
                      </span>
                      <input
                        id="numberOfBeds"
                        name="numberOfBeds"
                        type="number"
                        min="0"
                        className="form-input has-icon-left"
                        placeholder="e.g. 250"
                        value={form.numberOfBeds}
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="numberOfDoctors">
                      Total Doctors on Staff
                    </label>
                    <div className="input-wrapper">
                      <span className="input-icon">
                        <Stethoscope size={16} />
                      </span>
                      <input
                        id="numberOfDoctors"
                        name="numberOfDoctors"
                        type="number"
                        min="0"
                        className="form-input has-icon-left"
                        placeholder="e.g. 45"
                        value={form.numberOfDoctors}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>

                {/* Emergency Toggle */}
                <div
                  className="toggle-switch-wrapper"
                  onClick={() =>
                    setForm((prev) => ({ ...prev, emergencyService: !prev.emergencyService }))
                  }
                >
                  <div>
                    <div className="toggle-switch-label">🚨 24/7 Emergency & Trauma Support Available</div>
                    <div className="toggle-switch-desc">
                      Highlight this hospital in emergency searches and SOS ambulance alerts.
                    </div>
                  </div>
                  <div className={`toggle-switch ${form.emergencyService ? 'on' : ''}`}>
                    <div className="toggle-switch-handle" />
                  </div>
                </div>
              </div>

              {/* ── SECTION 4: Location & Address ── */}
              <div className="hospital-section-card">
                <div className="hospital-section-title">
                  <span className="hospital-section-icon">
                    <MapPin size={16} />
                  </span>
                  <span>4. Address & Geolocation</span>
                </div>

                <div className="form-group">
                  <label className="form-label required" htmlFor="fullAddress">
                    Full Street Address
                  </label>
                  <input
                    id="fullAddress"
                    name="fullAddress"
                    type="text"
                    className={`form-input ${errors.fullAddress ? 'error' : ''}`}
                    placeholder="e.g. 58 Canal Circular Road, Sector V"
                    value={form.fullAddress}
                    onChange={handleChange}
                  />
                  {errors.fullAddress && (
                    <p className="form-error" role="alert">
                      <AlertCircle size={13} /> {errors.fullAddress}
                    </p>
                  )}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label required" htmlFor="city">
                      City
                    </label>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      className={`form-input ${errors.city ? 'error' : ''}`}
                      placeholder="e.g. Kolkata"
                      value={form.city}
                      onChange={handleChange}
                    />
                    {errors.city && (
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.city}
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label required" htmlFor="state">
                      State
                    </label>
                    <input
                      id="state"
                      name="state"
                      type="text"
                      className={`form-input ${errors.state ? 'error' : ''}`}
                      placeholder="e.g. West Bengal"
                      value={form.state}
                      onChange={handleChange}
                    />
                    {errors.state && (
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.state}
                      </p>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label required" htmlFor="pinCode">
                      PIN Code
                    </label>
                    <input
                      id="pinCode"
                      name="pinCode"
                      type="text"
                      className={`form-input ${errors.pinCode ? 'error' : ''}`}
                      placeholder="e.g. 700054"
                      value={form.pinCode}
                      onChange={handleChange}
                    />
                    {errors.pinCode && (
                      <p className="form-error" role="alert">
                        <AlertCircle size={13} /> {errors.pinCode}
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ marginTop: '10px' }}>
                  <button
                    type="button"
                    className="geo-btn"
                    onClick={handleDetectLocation}
                    disabled={locating}
                  >
                    <Crosshair size={14} className={locating ? 'animate-spin' : ''} />
                    {locating ? 'Detecting Coordinates...' : 'Auto-Detect Current GPS Coordinates'}
                  </button>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" htmlFor="latitude">
                        Latitude
                      </label>
                      <input
                        id="latitude"
                        name="latitude"
                        type="text"
                        className="form-input"
                        placeholder="e.g. 22.5726"
                        value={form.latitude}
                        onChange={handleChange}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="longitude">
                        Longitude
                      </label>
                      <input
                        id="longitude"
                        name="longitude"
                        type="text"
                        className="form-input"
                        placeholder="e.g. 88.3639"
                        value={form.longitude}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* ── SECTION 5: License & Document Upload ── */}
              <div className="hospital-section-card">
                <div className="hospital-section-title">
                  <span className="hospital-section-icon">
                    <FileText size={16} />
                  </span>
                  <span>5. Upload License & Verification Document</span>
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
                    className={`hospital-upload-zone ${dragOver ? 'dragging' : ''}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <div className="hospital-upload-icon">
                      <UploadCloud size={24} />
                    </div>
                    <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.875rem' }}>
                      Click to browse or drag & drop hospital license document
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      Supports PDF, PNG, JPG, JPEG (Max 15MB)
                    </div>
                  </div>
                ) : (
                  <div className="hospital-upload-zone has-file">
                    <CheckCircle2 size={32} color="#10B981" />
                    <div style={{ fontWeight: 600, color: '#065F46', fontSize: '0.875rem' }}>
                      Document Attached
                    </div>
                    <div className="hospital-file-info">
                      <FileText size={16} color="#0284C7" />
                      <span>{documentFile.name}</span>
                      <span style={{ color: '#94A3B8' }}>
                        ({(documentFile.size / (1024 * 1024)).toFixed(2)} MB)
                      </span>
                      <button
                        type="button"
                        className="hospital-file-remove"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDocumentFile(null);
                        }}
                        title="Remove file"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Terms & Conditions ── */}
              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label className="form-checkbox-wrapper">
                  <input
                    type="checkbox"
                    name="terms"
                    className="form-checkbox"
                    checked={form.terms}
                    onChange={handleChange}
                    style={{ accentColor: '#0284C7' }}
                  />
                  <span className="form-checkbox-label">
                    I declare that the provided information, registration number, and hospital credentials are authentic and comply with clinical establishment regulations. I agree to the{' '}
                    <Link to="/terms" style={{ color: '#0284C7', fontWeight: 600 }}>
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" style={{ color: '#0284C7', fontWeight: 600 }}>
                      Healthcare Privacy Policies
                    </Link>
                    .
                  </span>
                </label>
                {errors.terms && (
                  <p className="form-error" role="alert">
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
                style={{
                  background: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)',
                  borderColor: '#0284C7',
                  boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
                }}
              >
                {loading ? 'Submitting Registration...' : 'Submit Hospital Registration'}
              </Button>
            </form>

            <div className="auth-bottom-link" style={{ marginTop: '20px' }}>
              Already registered your hospital?{' '}
              <Link to="/login" style={{ color: '#0284C7', fontWeight: 600 }}>
                Login here
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalRegister;
