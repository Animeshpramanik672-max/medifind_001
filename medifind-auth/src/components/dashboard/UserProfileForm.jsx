import React, { useState, useRef } from 'react';
import {
  User,
  Phone,
  MapPin,
  Camera,
  Upload,
  AlertCircle,
  Locate,
  CheckCircle2,
  Navigation,
  Compass,
  Globe,
} from 'lucide-react';
import Button from '../common/Button';
import MapAddressPicker from '../common/MapAddressPicker';
import { reverseGeocodeCoordinates } from '../../services/googleMapsService';
import { useLanguage } from '../../context/LanguageContext';
import './UserProfileForm.css';

const UserProfileForm = ({ onSuccess, existingProfile = {} }) => {
  const { language, setLanguage, isEnglish, isBengali, t } = useLanguage();
  const existingLoc = existingProfile.location || {};
  const existingCoords = existingLoc.coordinates || [];

  const formatDob = (val) => {
    if (!val) return '';
    try {
      if (typeof val === 'string' && val.length >= 10) return val.slice(0, 10);
      return new Date(val).toISOString().slice(0, 10);
    } catch {
      return '';
    }
  };

  const [form, setForm] = useState({
    name: existingProfile.name || '',
    phone: existingProfile.phone || '',
    gender: existingProfile.gender || '',
    bloodGroup: existingProfile.bloodGroup || '',
    dob: formatDob(existingProfile.dob),
    address: existingProfile.address || '',
    city: existingLoc.city || '',
    state: existingLoc.state || '',
    pinCode: existingLoc.pinCode || '',
    latitude: existingCoords[1] != null ? String(existingCoords[1]) : '',
    longitude: existingCoords[0] != null ? String(existingCoords[0]) : '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [isDetectingGps, setIsDetectingGps] = useState(false);
  const [gpsStatusMessage, setGpsStatusMessage] = useState('');
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(existingProfile.profilePhoto || '');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const photoRef = useRef();
  const initializedIdRef = useRef(null);

  // Synchronize form when existingProfile first loads or changes record
  React.useEffect(() => {
    if (!existingProfile || Object.keys(existingProfile).length === 0) return;
    if (initializedIdRef.current === (existingProfile._id || existingProfile.email)) return;
    initializedIdRef.current = existingProfile._id || existingProfile.email;

    const loc = existingProfile.location || {};
    const coords = loc.coordinates || [];

    setForm({
      name: existingProfile.name || '',
      phone: existingProfile.phone || '',
      gender: existingProfile.gender || '',
      bloodGroup: existingProfile.bloodGroup || '',
      dob: formatDob(existingProfile.dob),
      address: existingProfile.address || '',
      city: loc.city || '',
      state: loc.state || '',
      pinCode: loc.pinCode || '',
      latitude: coords[1] != null ? String(coords[1]) : '',
      longitude: coords[0] != null ? String(coords[0]) : '',
    });

    if (existingProfile.profilePhoto) {
      setPhotoPreview(existingProfile.profilePhoto);
    }
  }, [existingProfile]);

  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSelectBloodGroup = (bg) => {
    setForm((prev) => ({ ...prev, bloodGroup: prev.bloodGroup === bg ? '' : bg }));
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  // High-accuracy live GPS location detector
  const handleDetectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatusMessage('Geolocation is not supported by your browser.');
      return;
    }

    setIsDetectingGps(true);
    setGpsStatusMessage('Acquiring high-precision live GPS coordinates...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const accuracy = Math.round(position.coords.accuracy || 0);

        setForm((prev) => ({
          ...prev,
          latitude: lat.toFixed(6),
          longitude: lng.toFixed(6),
        }));

        // Cache GPS in session for immediate map sync
        try {
          sessionStorage.setItem(
            'medifind_user_gps',
            JSON.stringify({
              lat,
              lng,
              accuracy,
              timestamp: position.timestamp,
            })
          );
        } catch {
          // Ignore session storage error
        }

        // Reverse geocoding for city & address
        try {
          const geo = await reverseGeocodeCoordinates(lat, lng);
          setForm((prev) => ({
            ...prev,
            city: geo.city || prev.city,
            address: prev.address || geo.fullAddress || '',
          }));
          setGpsStatusMessage(
            `✓ Live GPS Location captured: ${geo.city || 'Detected'} (${lat.toFixed(4)}, ${lng.toFixed(4)}) ±${accuracy}m`
          );
        } catch {
          setGpsStatusMessage(
            `✓ Live GPS Coordinates captured: (${lat.toFixed(4)}, ${lng.toFixed(4)}) ±${accuracy}m`
          );
        }
        setIsDetectingGps(false);
      },
      (err) => {
        setIsDetectingGps(false);
        setGpsStatusMessage('Unable to retrieve GPS signal. Please check browser permissions.');
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  // Handler when user clicks/drags pin on the map
  const handleMapLocationSelect = (loc) => {
    setForm((prev) => ({
      ...prev,
      address: loc.fullAddress || loc.address || prev.address,
      city: loc.city || prev.city,
      state: loc.state || prev.state,
      pinCode: loc.pinCode || prev.pinCode,
      latitude: String(loc.lat),
      longitude: String(loc.lng),
    }));
    setGpsStatusMessage(`✓ Location selected on map: ${loc.city || 'Coordinates'} (${loc.lat}, ${loc.lng})`);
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
      fd.append('name', form.name);
      fd.append('phone', form.phone);
      fd.append('gender', form.gender);
      fd.append('bloodGroup', form.bloodGroup);
      fd.append('dob', form.dob);
      fd.append('address', form.address);
      fd.append('city', form.city);
      fd.append('state', form.state);
      fd.append('pinCode', form.pinCode);
      if (form.latitude) fd.append('latitude', form.latitude);
      if (form.longitude) fd.append('longitude', form.longitude);
      if (photoFile) fd.append('profilePhoto', photoFile);

      await onSuccess(fd);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 5000);
    } finally {
      setLoading(false);
    }
  };

  // Preview coordinates for mini map
  const parsedLat = parseFloat(form.latitude);
  const parsedLng = parseFloat(form.longitude);
  const hasValidCoords = !isNaN(parsedLat) && !isNaN(parsedLng);

  return (
    <div className="upf-card">
      <div className="upf-header">
        <div className="upf-header-icon">
          <User size={24} color="#19b5a5" />
        </div>
        <div>
          <h2 className="upf-title">Personal Details & Location</h2>
          <p className="upf-subtitle">
            Manage your profile and GPS home location for accurate hospital routing and emergency response.
          </p>
        </div>
      </div>

      {saveSuccess && (
        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '12px 16px', marginBottom: '1.25rem', color: '#065f46', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 600 }}>
          <CheckCircle2 size={18} color="#059669" />
          <span>Profile updated successfully! Your healthcare details and GPS location are saved.</span>
        </div>
      )}

      <form className="upf-form" onSubmit={handleSubmit} noValidate>
        {/* Photo */}
        <div className="upf-photo-section">
          <div className="upf-photo-wrap" onClick={() => photoRef.current.click()}>
            {photoPreview ? (
              <img src={photoPreview} alt="Profile" className="upf-photo-img" />
            ) : (
              <div className="upf-photo-placeholder">
                <Camera size={28} color="#19b5a5" />
                <span>Upload</span>
              </div>
            )}
            <div className="upf-photo-overlay">
              <Camera size={16} color="#fff" />
            </div>
          </div>
          <div>
            <p className="upf-photo-label">Your Photo</p>
            <p className="upf-photo-hint">Upload a clear photo — JPEG, PNG or WebP · Max 5 MB</p>
            <button type="button" className="upf-photo-btn" onClick={() => photoRef.current.click()}>
              <Upload size={13} /> Upload Photo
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

        {/* Name & Phone */}
        <div className="upf-row">
          <div className="upf-group">
            <label className="upf-label required">Your Full Name</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon">
                <User size={15} />
              </span>
              <input
                type="text"
                name="name"
                className={`upf-input ${errors.name ? 'error' : ''}`}
                placeholder="e.g. Animesh Pramanik"
                value={form.name}
                onChange={handleChange}
              />
            </div>
            {errors.name && (
              <p className="upf-error">
                <AlertCircle size={13} /> {errors.name}
              </p>
            )}
          </div>

          <div className="upf-group">
            <label className="upf-label">Phone Number</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon">
                <Phone size={15} />
              </span>
              <input
                type="tel"
                name="phone"
                className="upf-input"
                placeholder="e.g. +91 98765 43210"
                value={form.phone}
                onChange={handleChange}
              />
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
              <input
                type="date"
                name="dob"
                className="upf-input"
                value={form.dob}
                onChange={handleChange}
                max={new Date().toISOString().split('T')[0]}
              />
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

        {/* ── LOCATION & LIVE GPS SECTION ── */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.04), rgba(25, 181, 165, 0.04))',
            border: '1px solid rgba(2, 132, 199, 0.15)',
            borderRadius: '16px',
            padding: '1.25rem',
            marginBottom: '1rem',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '1rem',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={18} color="#0284c7" />
                <h4 style={{ margin: 0, fontSize: '1rem', color: '#0f172a' }}>
                  Profile Location & Live GPS
                </h4>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                Save your home or work address for 1-click distance calculations to clinics and hospitals.
              </p>
            </div>

            {/* GPS Auto-Detect Button */}
            <button
              type="button"
              className="upf-photo-btn"
              onClick={handleDetectCurrentLocation}
              disabled={isDetectingGps}
              style={{
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                padding: '8px 14px',
                fontSize: '0.82rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              <Locate size={15} className={isDetectingGps ? 'animate-spin' : ''} />
              <span>{isDetectingGps ? 'Detecting GPS...' : '📍 Auto-Detect Current Location'}</span>
            </button>
          </div>

          {gpsStatusMessage && (
            <div
              style={{
                background: gpsStatusMessage.startsWith('✓') ? '#f0fdf4' : '#fef2f2',
                border: `1px solid ${gpsStatusMessage.startsWith('✓') ? '#bbf7d0' : '#fecaca'}`,
                color: gpsStatusMessage.startsWith('✓') ? '#166534' : '#991b1b',
                padding: '8px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                marginBottom: '1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <Compass size={14} />
              <span>{gpsStatusMessage}</span>
            </div>
          )}

          {/* Address textarea */}
          <div className="upf-group" style={{ marginBottom: '1rem' }}>
            <label className="upf-label">Street / Full Address</label>
            <div className="upf-input-wrapper">
              <span className="upf-icon upf-icon-top">
                <MapPin size={15} />
              </span>
              <textarea
                name="address"
                className="upf-input upf-textarea"
                rows={2}
                placeholder="e.g. 12/A Park Street, Kolkata — 700016"
                value={form.address}
                onChange={handleChange}
              />
            </div>
          </div>

          {/* City, State, Pin Code */}
          <div className="upf-row" style={{ marginBottom: '1rem' }}>
            <div className="upf-group">
              <label className="upf-label">City / Town</label>
              <div className="upf-input-wrapper">
                <input
                  type="text"
                  name="city"
                  className="upf-input"
                  placeholder="e.g. Kolkata"
                  value={form.city}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="upf-group">
              <label className="upf-label">State</label>
              <div className="upf-input-wrapper">
                <input
                  type="text"
                  name="state"
                  className="upf-input"
                  placeholder="e.g. West Bengal"
                  value={form.state}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="upf-group">
              <label className="upf-label">Postal / Pin Code</label>
              <div className="upf-input-wrapper">
                <input
                  type="text"
                  name="pinCode"
                  className="upf-input"
                  placeholder="e.g. 700016"
                  value={form.pinCode}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          {/* GPS Coordinates (Read-only or manual edit) */}
          <div className="upf-row" style={{ marginBottom: '1rem' }}>
            <div className="upf-group">
              <label className="upf-label">GPS Latitude</label>
              <div className="upf-input-wrapper">
                <input
                  type="text"
                  name="latitude"
                  className="upf-input"
                  placeholder="e.g. 22.5726"
                  value={form.latitude}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="upf-group">
              <label className="upf-label">GPS Longitude</label>
              <div className="upf-input-wrapper">
                <input
                  type="text"
                  name="longitude"
                  className="upf-input"
                  placeholder="e.g. 88.3639"
                  value={form.longitude}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          {/* Interactive Map Address Selector */}
          <div style={{ marginTop: '0.85rem' }}>
            <MapAddressPicker
              initialLat={form.latitude}
              initialLng={form.longitude}
              initialAddress={form.address || form.city}
              onSelectLocation={handleMapLocationSelect}
              label="Click or Drag on Map to Pinpoint Your Home Address"
              pinColor="#8b5cf6"
              pinEmoji="🏠"
              height="260px"
            />
          </div>
        </div>

        {/* ── LANGUAGE & REGIONAL SETTINGS SECTION ── */}
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.05), rgba(16, 185, 129, 0.05))',
            border: '1.5px solid rgba(2, 132, 199, 0.18)',
            borderRadius: '16px',
            padding: '1.25rem',
            marginBottom: '1.5rem',
            boxShadow: '0 2px 8px rgba(2, 132, 199, 0.04)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(2, 132, 199, 0.12)',
                  color: '#0284c7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Globe size={20} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                  {t('settings.title')}
                </h4>
                <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                  {t('settings.desc')}
                </p>
              </div>
            </div>

            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                color: '#0284c7',
                background: '#e0f2fe',
                padding: '4px 12px',
                borderRadius: '9999px',
                border: '1px solid #bae6fd',
              }}
            >
              {t('settings.currentLang')}: {isBengali ? 'বাংলা' : 'English'}
            </span>
          </div>

          {/* Language Cards Options */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {/* English Option Card */}
            <div
              onClick={() => setLanguage('en')}
              style={{
                cursor: 'pointer',
                background: '#ffffff',
                border: isEnglish ? '2px solid #0284c7' : '1.5px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                transition: 'all 0.2s ease',
                boxShadow: isEnglish ? '0 4px 14px rgba(2, 132, 199, 0.12)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.25rem' }}>🌐</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>
                    {t('settings.englishTitle')}
                  </strong>
                </div>
                {isEnglish && (
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: '#16a34a',
                      background: '#dcfce7',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                    }}
                  >
                    ✓ {t('settings.selected')}
                  </span>
                )}
              </div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b', lineHeight: 1.4 }}>
                {t('settings.englishDesc')}
              </p>
            </div>

            {/* Bengali Option Card */}
            <div
              onClick={() => setLanguage('bn')}
              style={{
                cursor: 'pointer',
                background: '#ffffff',
                border: isBengali ? '2px solid #0284c7' : '1.5px solid #e2e8f0',
                borderRadius: '12px',
                padding: '14px',
                transition: 'all 0.2s ease',
                boxShadow: isBengali ? '0 4px 14px rgba(2, 132, 199, 0.12)' : 'none',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.25rem' }}>🗣️</span>
                  <strong style={{ fontSize: '0.92rem', color: '#0f172a' }}>
                    {t('settings.bengaliTitle')}
                  </strong>
                </div>
                {isBengali && (
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: '#16a34a',
                      background: '#dcfce7',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                    }}
                  >
                    ✓ {t('settings.selected')}
                  </span>
                )}
              </div>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#64748b', lineHeight: 1.4 }}>
                {t('settings.bengaliDesc')}
              </p>
            </div>
          </div>
        </div>

        <Button type="submit" variant="primary" fullWidth loading={loading} size="lg">
          {loading ? 'Saving Changes...' : '✓ Save My Profile & Location'}
        </Button>
      </form>
    </div>
  );
};

export default UserProfileForm;
