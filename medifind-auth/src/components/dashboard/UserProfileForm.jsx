import React, { useState, useRef } from 'react';
import { User, Phone, MapPin, Camera, Upload, AlertCircle, Droplets } from 'lucide-react';
import Button from '../common/Button';
import './UserProfileForm.css';

const UserProfileForm = ({ onSuccess, existingProfile = {} }) => {
  const [form, setForm] = useState({
    name:       existingProfile.name       || '',
    phone:      existingProfile.phone      || '',
    gender:     existingProfile.gender     || '',
    bloodGroup: existingProfile.bloodGroup || '',
    dob:        existingProfile.dob ? existingProfile.dob.slice(0, 10) : '',
    address:    existingProfile.address    || '',
  });
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);
  const [photoFile,    setPhotoFile]    = useState(null);
  const [photoPreview, setPhotoPreview] = useState(existingProfile.profilePhoto || '');
  const photoRef = useRef();

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const handleSelectBloodGroup = (bg) => {
    setForm(prev => ({ ...prev, bloodGroup: prev.bloodGroup === bg ? '' : bg }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Name is required.';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) return setErrors(errs);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('name',       form.name);
      fd.append('phone',      form.phone);
      fd.append('gender',     form.gender);
      fd.append('bloodGroup', form.bloodGroup);
      fd.append('dob',        form.dob);
      fd.append('address',    form.address);
      if (photoFile) fd.append('profilePhoto', photoFile);
      await onSuccess(fd);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="upf-card">
      <div className="upf-header">
        <div className="upf-header-icon"><User size={24} color="#19b5a5" /></div>
        <div>
          <h2 className="upf-title">Personal Details</h2>
          <p className="upf-subtitle">Manage your profile information to help doctors serve you better.</p>
        </div>
      </div>

      <form className="upf-form" onSubmit={handleSubmit} noValidate>

        {/* Photo */}
        <div className="upf-photo-section">
          <div className="upf-photo-wrap" onClick={() => photoRef.current.click()}>
            {photoPreview
              ? <img src={photoPreview} alt="Profile" className="upf-photo-img" />
              : <div className="upf-photo-placeholder"><Camera size={28} color="#19b5a5" /><span>Upload</span></div>
            }
            <div className="upf-photo-overlay"><Camera size={16} color="#fff" /></div>
          </div>
          <div>
            <p className="upf-photo-label">Your Photo</p>
            <p className="upf-photo-hint">Upload a clear photo — JPEG, PNG or WebP · Max 5 MB</p>
            <button type="button" className="upf-photo-btn" onClick={() => photoRef.current.click()}>
              <Upload size={13} /> Upload Photo
            </button>
          </div>
          <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp"
            style={{ display: 'none' }} onChange={handlePhotoChange} />
        </div>

        {/* Name & Phone */}
        <div className="upf-row">
          <div className="upf-group">
            <label className="upf-label required">Your Full Name</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon"><User size={15} /></span>
              <input type="text" name="name" className={`upf-input ${errors.name ? 'error' : ''}`}
                placeholder="e.g. Animesh Pramanik" value={form.name} onChange={handleChange} />
            </div>
            {errors.name && <p className="upf-error"><AlertCircle size={13} /> {errors.name}</p>}
          </div>

          <div className="upf-group">
            <label className="upf-label">Phone Number</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon"><Phone size={15} /></span>
              <input type="tel" name="phone" className="upf-input"
                placeholder="e.g. +91 98765 43210" value={form.phone} onChange={handleChange} />
            </div>
          </div>
        </div>

        {/* Gender & DOB */}
        <div className="upf-row">
          <div className="upf-group">
            <label className="upf-label">Gender</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon">👤</span>
              <select name="gender" className="upf-input upf-select" value={form.gender} onChange={handleChange}>
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="upf-group">
            <label className="upf-label">Date of Birth</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon">🎂</span>
              <input type="date" name="dob" className="upf-input"
                value={form.dob} onChange={handleChange} max={new Date().toISOString().split('T')[0]} />
            </div>
          </div>
        </div>

        {/* Blood Group */}
        <div className="upf-group">
          <div className="upf-blood-header">
            <label className="upf-label">Blood Group</label>
            {form.bloodGroup && (
              <span className="upf-blood-selected-tag">
                🩸 Selected: <strong>{form.bloodGroup}</strong>
              </span>
            )}
          </div>
          <div className="upf-blood-container">
            <div className="upf-blood-chips">
              {BLOOD_GROUPS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  className={`upf-blood-chip ${form.bloodGroup === bg ? 'active' : ''}`}
                  onClick={() => handleSelectBloodGroup(bg)}
                >
                  <span className="upf-blood-drop">🩸</span>
                  <span className="upf-blood-text">{bg}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="upf-group">
          <label className="upf-label">Home Address</label>
          <div className="upf-input-wrapper">
            <span className="upf-icon upf-icon-top"><MapPin size={15} /></span>
            <textarea name="address" className="upf-input upf-textarea" rows={2}
              placeholder="e.g. 12/A Park Street, Kolkata — 700016"
              value={form.address} onChange={handleChange} />
          </div>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={loading} size="lg">
          {loading ? 'Saving Changes...' : '✓ Save My Profile'}
        </Button>
      </form>
    </div>
  );
};

export default UserProfileForm;
