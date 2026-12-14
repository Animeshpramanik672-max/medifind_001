import React, { useState, useRef, useEffect } from 'react';
import {
  Stethoscope, Briefcase, DollarSign, MapPin, FileText,
  Phone, AlertCircle, Camera, Upload, X, Eye, BadgeCheck
} from 'lucide-react';
import Button from '../common/Button';
import MapAddressPicker from '../common/MapAddressPicker';
import './DoctorProfileForm.css';

import { SPECIALIZATIONS } from '../../utils/constants';

const DoctorProfileForm = ({ onSuccess, existingProfile = {} }) => {
  const existingLoc = existingProfile.location || {};
  const existingCoords = existingLoc.coordinates || [];

  // Determine initial specialization state
  const isCustomSpec = existingProfile.specialization && 
                       !SPECIALIZATIONS.includes(existingProfile.specialization) && 
                       existingProfile.specialization !== 'Other';

  const [form, setForm] = useState({
    specialization:  isCustomSpec ? 'Other' : (existingProfile.specialization || ''),
    experienceYears: existingProfile.experienceYears || '',
    consultationFee: existingProfile.consultationFee || '',
    clinicAddress:   existingProfile.clinicAddress   || '',
    city:            existingProfile.city            || existingLoc.city    || '',
    state:           existingProfile.state           || existingLoc.state   || '',
    pinCode:         existingProfile.pinCode         || existingLoc.pinCode || '',
    latitude:        existingCoords[1] != null ? String(existingCoords[1]) : '',
    longitude:       existingCoords[0] != null ? String(existingCoords[0]) : '',
    hospitalName:    existingProfile.hospitalName    || '',
    bio:             existingProfile.bio             || '',
    phone:           existingProfile.phone           || '',
    licenseNumber:   existingProfile.licenseNumber   || '',
  });
  
  const [customSpecialization, setCustomSpecialization] = useState(isCustomSpec ? existingProfile.specialization : '');

  const [errors, setErrors]   = useState({});
  const [loading, setLoading] = useState(false);

  // File states
  const [profilePhotoFile,    setProfilePhotoFile]    = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState(existingProfile.profilePhoto || '');
  const [licenseDocFile,      setLicenseDocFile]      = useState(null);
  const [docFiles,            setDocFiles]            = useState([]);

  const photoRef   = useRef();
  const licRef     = useRef();
  const docsRef    = useRef();
  const initializedIdRef = useRef(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Synchronize form when existingProfile arrives or changes record
  useEffect(() => {
    if (!existingProfile || Object.keys(existingProfile).length === 0) return;
    if (initializedIdRef.current === (existingProfile._id || existingProfile.email)) return;
    initializedIdRef.current = existingProfile._id || existingProfile.email;

    const loc = existingProfile.location || {};
    const coords = loc.coordinates || [];
    const custom = existingProfile.specialization && 
                   !SPECIALIZATIONS.includes(existingProfile.specialization) && 
                   existingProfile.specialization !== 'Other';

    setForm({
      specialization:  custom ? 'Other' : (existingProfile.specialization || ''),
      experienceYears: existingProfile.experienceYears != null ? existingProfile.experienceYears : '',
      consultationFee: existingProfile.consultationFee != null ? existingProfile.consultationFee : '',
      clinicAddress:   existingProfile.clinicAddress   || '',
      city:            existingProfile.city            || loc.city    || '',
      state:           existingProfile.state           || loc.state   || '',
      pinCode:         existingProfile.pinCode         || loc.pinCode || '',
      latitude:        coords[1] != null ? String(coords[1]) : '',
      longitude:       coords[0] != null ? String(coords[0]) : '',
      hospitalName:    existingProfile.hospitalName    || '',
      bio:             existingProfile.bio             || '',
      phone:           existingProfile.phone           || '',
      licenseNumber:   existingProfile.licenseNumber   || '',
    });

    if (custom) {
      setCustomSpecialization(existingProfile.specialization);
    }
    if (existingProfile.profilePhoto) {
      setProfilePhotoPreview(existingProfile.profilePhoto);
    }
  }, [existingProfile]);

  // ─── Handlers ───────────────────────────────────────────────
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setProfilePhotoFile(file);
    setProfilePhotoPreview(URL.createObjectURL(file));
  };

  const handleLicenseDocChange = (e) => {
    const file = e.target.files[0];
    if (file) setLicenseDocFile(file);
  };

  const handleDocsChange = (e) => {
    const selected = Array.from(e.target.files);
    setDocFiles(prev => [...prev, ...selected].slice(0, 5)); // max 5
  };

  const removeDoc = (idx) => setDocFiles(prev => prev.filter((_, i) => i !== idx));

  // Handler when doctor selects clinic address on the map
  const handleMapLocationSelect = (loc) => {
    setForm((prev) => ({
      ...prev,
      clinicAddress: loc.fullAddress || loc.address || prev.clinicAddress,
      city: loc.city || prev.city,
      state: loc.state || prev.state,
      pinCode: loc.pinCode || prev.pinCode,
      latitude: String(loc.lat),
      longitude: String(loc.lng),
    }));
  };

  // ─── Validation ─────────────────────────────────────────────
  const validate = () => {
    const errs = {};
    if (!form.specialization)  errs.specialization  = 'Specialization is required.';
    if (!form.experienceYears || isNaN(form.experienceYears) || Number(form.experienceYears) < 0)
      errs.experienceYears = 'Enter a valid experience in years.';
    if (!form.consultationFee || isNaN(form.consultationFee) || Number(form.consultationFee) <= 0)
      errs.consultationFee = 'Enter a valid consultation fee.';
    return errs;
  };

  // ─── Submit ─────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) return setErrors(errs);

    setLoading(true);
    try {
      // Always use FormData so files are included
      const fd = new FormData();
      
      const finalSpecialization = form.specialization === 'Other' && customSpecialization.trim() 
        ? customSpecialization.trim() 
        : form.specialization;

      fd.append('specialization',  finalSpecialization);
      fd.append('experienceYears', form.experienceYears);
      fd.append('consultationFee', form.consultationFee);
      fd.append('clinicAddress',   form.clinicAddress);
      if (form.city)      fd.append('city', form.city);
      if (form.state)     fd.append('state', form.state);
      if (form.pinCode)   fd.append('pinCode', form.pinCode);
      if (form.latitude)  fd.append('latitude', form.latitude);
      if (form.longitude) fd.append('longitude', form.longitude);
      fd.append('hospitalName',    form.hospitalName);
      fd.append('bio',             form.bio);
      fd.append('phone',           form.phone);
      fd.append('licenseNumber',   form.licenseNumber);

      if (profilePhotoFile)  fd.append('profilePhoto',    profilePhotoFile);
      if (licenseDocFile)    fd.append('licenseDocument', licenseDocFile);
      docFiles.forEach(f => fd.append('documents', f));

      await onSuccess(fd);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } finally {
      setLoading(false);
    }
  };

  // ─── Render ─────────────────────────────────────────────────
  return (
    <div className="dpf-card">
      {/* Header */}
      <div className="dpf-header">
        <div className="dpf-header-icon">
          <Stethoscope size={26} color="#34A853" />
        </div>
        <div>
          <h2 className="dpf-title">
            {existingProfile.isProfileComplete ? 'Edit Your Medical Profile' : 'Set Up Your Doctor Profile'}
          </h2>
          <p className="dpf-subtitle">
            {existingProfile.isProfileComplete
              ? 'Keep your credentials and availability current so patients can find and trust you.'
              : 'Provide your professional details so patients can discover, evaluate, and book you with confidence.'}
          </p>
        </div>
      </div>

      {saveSuccess && (
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '12px 16px', marginBottom: '1.25rem', color: '#065f46', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 600 }}>
          <BadgeCheck size={18} color="#34A853" />
          <span>Profile saved successfully! Your medical profile is published across MediFind.</span>
        </div>
      )}

      <form className="dpf-form" onSubmit={handleSubmit} noValidate>

        {/* ── PROFILE PHOTO ── */}
        <div className="dpf-photo-section">
          <div className="dpf-photo-wrap" onClick={() => photoRef.current.click()}>
            {profilePhotoPreview
              ? <img src={profilePhotoPreview} alt="Profile" className="dpf-photo-img" />
              : <div className="dpf-photo-placeholder"><Camera size={30} color="#34A853" /><span>Upload Photo</span></div>
            }
            <div className="dpf-photo-overlay"><Camera size={18} color="#fff" /></div>
          </div>
          <div>
            <p className="dpf-photo-label">Your Profile Photo</p>
            <p className="dpf-photo-hint">A clear headshot builds patient trust — JPEG, PNG or WebP · Max 5 MB</p>
            <button type="button" className="dpf-photo-btn" onClick={() => photoRef.current.click()}>
              <Upload size={14} /> Upload Photo
            </button>
          </div>
          <input
            ref={photoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            style={{ display: 'none' }}
            onChange={handlePhotoChange}
          />
        </div>

        <div className="dpf-divider" />

        {/* ── SPECIALIZATION & PHONE ── */}
        <div className="dpf-row">
          <div className="dpf-group">
            <label className="dpf-label required">Your Specialization</label>
            <div className="dpf-input-wrapper">
              <span className="dpf-icon"><Stethoscope size={15} /></span>
              <select
                name="specialization"
                className={`dpf-input dpf-select ${errors.specialization ? 'error' : ''}`}
                value={form.specialization}
                onChange={handleChange}
              >
                <option value="">Select specialization</option>
                {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {form.specialization === 'Other' && (
              <div className="dpf-input-wrapper" style={{ marginTop: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Type your specialization"
                  className="dpf-input"
                  value={customSpecialization}
                  onChange={(e) => setCustomSpecialization(e.target.value)}
                />
              </div>
            )}
            {errors.specialization && <p className="dpf-error"><AlertCircle size={13} /> {errors.specialization}</p>}
          </div>

          <div className="dpf-group">
            <label className="dpf-label">Contact Number</label>
            <div className="dpf-input-wrapper">
              <span className="dpf-icon"><Phone size={15} /></span>
              <input type="tel" name="phone" className="dpf-input"
                placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
            </div>
          </div>
        </div>

        {/* ── EXPERIENCE & FEE ── */}
        <div className="dpf-row">
          <div className="dpf-group">
            <label className="dpf-label required">Years of Experience</label>
            <div className="dpf-input-wrapper">
              <span className="dpf-icon"><Briefcase size={15} /></span>
              <input type="number" name="experienceYears" min="0" max="60"
                className={`dpf-input ${errors.experienceYears ? 'error' : ''}`}
                placeholder="e.g. 8" value={form.experienceYears} onChange={handleChange} />
            </div>
            {errors.experienceYears && <p className="dpf-error"><AlertCircle size={13} /> {errors.experienceYears}</p>}
          </div>

          <div className="dpf-group">
            <label className="dpf-label required">Consultation Fee (₹)</label>
            <div className="dpf-input-wrapper">
              <span className="dpf-icon"><DollarSign size={15} /></span>
              <input type="number" name="consultationFee" min="0"
                className={`dpf-input ${errors.consultationFee ? 'error' : ''}`}
                placeholder="e.g. 500" value={form.consultationFee} onChange={handleChange} />
            </div>
            {errors.consultationFee && <p className="dpf-error"><AlertCircle size={13} /> {errors.consultationFee}</p>}
          </div>
        </div>

        {/* ── HOSPITAL NAME & ADDRESS ── */}
        <div className="dpf-group">
          <label className="dpf-label">Hospital / Clinic Name</label>
          <div className="dpf-input-wrapper">
            <span className="dpf-icon">🏥</span>
            <input type="text" name="hospitalName" className="dpf-input"
              placeholder="e.g. Apollo Hospital"
              value={form.hospitalName} onChange={handleChange} />
          </div>
        </div>

        <div className="dpf-group">
          <label className="dpf-label">Clinic / Hospital Address</label>
          <div className="dpf-input-wrapper">
            <span className="dpf-icon dpf-icon-top"><MapPin size={15} /></span>
            <textarea name="clinicAddress" className="dpf-input dpf-textarea" rows={2}
              placeholder="e.g. 42, MG Road, Sector 14, Kolkata — 700091"
              value={form.clinicAddress} onChange={handleChange} />
          </div>
        </div>

        {/* Regional details */}
        <div className="dpf-row">
          <div className="dpf-group">
            <label className="dpf-label">City</label>
            <div className="dpf-input-wrapper">
              <input
                type="text"
                name="city"
                className="dpf-input"
                placeholder="e.g. Kolkata"
                value={form.city}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="dpf-group">
            <label className="dpf-label">State</label>
            <div className="dpf-input-wrapper">
              <input
                type="text"
                name="state"
                className="dpf-input"
                placeholder="e.g. West Bengal"
                value={form.state}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="dpf-group">
            <label className="dpf-label">Postal / Pin Code</label>
            <div className="dpf-input-wrapper">
              <input
                type="text"
                name="pinCode"
                className="dpf-input"
                placeholder="e.g. 700091"
                value={form.pinCode}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* Interactive Map Location Selector */}
        <div style={{ marginTop: '0.5rem', marginBottom: '1.25rem' }}>
          <MapAddressPicker
            initialLat={form.latitude}
            initialLng={form.longitude}
            initialAddress={form.clinicAddress || form.city}
            onSelectLocation={handleMapLocationSelect}
            label="Click or Drag on Map to Select Clinic Location"
            pinColor="#34A853"
            pinEmoji="🩺"
            height="260px"
          />
        </div>

        {/* ── BIO ── */}
        <div className="dpf-group">
          <label className="dpf-label">About You</label>
          <div className="dpf-input-wrapper">
            <span className="dpf-icon dpf-icon-top"><FileText size={15} /></span>
            <textarea name="bio" className="dpf-input dpf-textarea" rows={4} maxLength={1000}
              placeholder="Share your expertise, education, achievements, and what makes your practice unique..."
              value={form.bio} onChange={handleChange} />
          </div>
          <p className="dpf-hint">{form.bio.length}/1000 characters</p>
        </div>

        <div className="dpf-divider" />

        {/* ── LICENSE ── */}
        <div className="dpf-section-title"><BadgeCheck size={16} color="#34A853" /> Verification & Documents</div>

        <div className="dpf-row">
          <div className="dpf-group">
            <label className="dpf-label">Medical License Number</label>
            <div className="dpf-input-wrapper">
              <span className="dpf-icon"><BadgeCheck size={15} /></span>
              <input type="text" name="licenseNumber" className="dpf-input"
                placeholder="e.g. MCI-123456" value={form.licenseNumber} onChange={handleChange} />
            </div>
          </div>

          {/* License Document Upload */}
          <div className="dpf-group">
            <label className="dpf-label">License Document</label>
            <div
              className="dpf-upload-box"
              onClick={() => licRef.current.click()}
            >
              {licenseDocFile ? (
                <div className="dpf-upload-preview">
                  <FileText size={20} color="#34A853" />
                  <span className="dpf-upload-name">{licenseDocFile.name}</span>
                  <button type="button" className="dpf-remove-btn" onClick={(e) => { e.stopPropagation(); setLicenseDocFile(null); }}>
                    <X size={14} />
                  </button>
                </div>
              ) : existingProfile.licenseDocument ? (
                <div className="dpf-upload-preview">
                  <FileText size={20} color="#34A853" />
                  <span className="dpf-upload-name">Document uploaded</span>
                  <a href={existingProfile.licenseDocument} target="_blank" rel="noreferrer" className="dpf-view-link" onClick={e => e.stopPropagation()}>
                    <Eye size={14} /> View
                  </a>
                </div>
              ) : (
                <div className="dpf-upload-empty">
                  <Upload size={20} color="#94a3b8" />
                  <span>Click to upload PDF or image</span>
                </div>
              )}
            </div>
            <input ref={licRef} type="file" accept=".pdf,image/jpeg,image/png"
              style={{ display: 'none' }} onChange={handleLicenseDocChange} />
          </div>
        </div>

        {/* ── ADDITIONAL DOCUMENTS ── */}
        <div className="dpf-group">
          <label className="dpf-label">Additional Documents <span className="dpf-hint-inline">(Degrees, Certificates — up to 5)</span></label>
          <div className="dpf-upload-box dpf-docs-box" onClick={() => docsRef.current.click()}>
            <Upload size={18} color="#94a3b8" />
            <span>Click to add documents (PDF / Image)</span>
          </div>
          <input ref={docsRef} type="file" accept=".pdf,image/jpeg,image/png"
            multiple style={{ display: 'none' }} onChange={handleDocsChange} />

          {/* Preview list */}
          {docFiles.length > 0 && (
            <div className="dpf-docs-list">
              {docFiles.map((f, i) => (
                <div key={i} className="dpf-doc-item">
                  <FileText size={15} color="#34A853" />
                  <span className="dpf-upload-name">{f.name}</span>
                  <button type="button" className="dpf-remove-btn" onClick={() => removeDoc(i)}>
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Already uploaded docs */}
          {existingProfile.documents && existingProfile.documents.length > 0 && (
            <div className="dpf-docs-list">
              <p className="dpf-hint" style={{marginBottom:'0.25rem'}}>Previously uploaded:</p>
              {existingProfile.documents.map((url, i) => (
                <div key={i} className="dpf-doc-item">
                  <FileText size={15} color="#64748b" />
                  <span className="dpf-upload-name">Document {i + 1}</span>
                  <a href={url} target="_blank" rel="noreferrer" className="dpf-view-link">
                    <Eye size={14} /> View
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button type="submit" variant="primary" fullWidth loading={loading} size="lg">
          {loading ? 'Saving Profile...' : '✓ Save & Publish Profile'}
        </Button>
      </form>
    </div>
  );
};

export default DoctorProfileForm;
