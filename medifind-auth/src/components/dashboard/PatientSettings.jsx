import React, { useState } from 'react';
import {
  Settings,
  Globe,
  Sun,
  Moon,
  Bell,
  User,
  Shield,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './PatientSettings.css';

const PatientSettings = ({ user, onNavigateProfile, darkMode, onToggleDarkMode }) => {
  const { language, setLanguage, isEnglish, isBengali, t } = useLanguage();

  // Notification Preferences state (persisted locally)
  const [notifAppts, setNotifAppts] = useState(() => {
    return localStorage.getItem('medifind_pref_appts') !== 'false';
  });
  const [notifEmergency, setNotifEmergency] = useState(() => {
    return localStorage.getItem('medifind_pref_emer') !== 'false';
  });

  const toggleNotifAppts = () => {
    const nextVal = !notifAppts;
    setNotifAppts(nextVal);
    localStorage.setItem('medifind_pref_appts', String(nextVal));
  };

  const toggleNotifEmergency = () => {
    const nextVal = !notifEmergency;
    setNotifEmergency(nextVal);
    localStorage.setItem('medifind_pref_emer', String(nextVal));
  };

  return (
    <div className="patient-settings-container">
      {/* ── Page Header ── */}
      <div className="ps-header">
        <div className="ps-header-icon">
          <Settings size={26} />
        </div>
        <div className="ps-header-text">
          <h2>{t('nav.settings', 'Settings')} & Preferences</h2>
          <p>{t('settings.desc', 'Choose your preferred language for the MediFind patient portal interface.')}</p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          1. PRIMARY SECTION: LANGUAGE SELECTION SETTING
          ══════════════════════════════════════════════════════════════ */}
      <div className="ps-card">
        <div className="ps-card-header">
          <div className="ps-card-title-group">
            <div className="ps-card-icon blue">
              <Globe size={20} />
            </div>
            <div>
              <h3 className="ps-card-title">{t('settings.title', 'Language & Regional Preferences')}</h3>
              <p className="ps-card-subtitle">
                {t('settings.desc', 'Choose your preferred language for the MediFind patient portal interface.')}
              </p>
            </div>
          </div>

          <span className="ps-status-pill">
            <Sparkles size={13} />
            {t('settings.currentLang', 'Current Language')}: <strong>{isBengali ? 'বাংলা' : 'English'}</strong>
          </span>
        </div>

        <div className="ps-options-grid">
          {/* English Language Option Card */}
          <div
            className={`ps-option-card ${isEnglish ? 'selected' : ''}`}
            onClick={() => setLanguage('en')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setLanguage('en')}
          >
            <div>
              <div className="ps-opt-top">
                <div className="ps-opt-label-group">
                  <span className="ps-opt-emoji">🌐</span>
                  <span className="ps-opt-name">{t('settings.englishTitle', 'English')}</span>
                </div>
                {isEnglish && (
                  <span className="ps-opt-badge">
                    ✓ {t('settings.selected', 'Selected')}
                  </span>
                )}
              </div>
              <p className="ps-opt-desc">
                {t('settings.englishDesc', 'International English interface with standard medical terminology.')}
              </p>
            </div>
          </div>

          {/* Bengali (বাংলা) Language Option Card */}
          <div
            className={`ps-option-card ${isBengali ? 'selected' : ''}`}
            onClick={() => setLanguage('bn')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setLanguage('bn')}
          >
            <div>
              <div className="ps-opt-top">
                <div className="ps-opt-label-group">
                  <span className="ps-opt-emoji">🗣️</span>
                  <span className="ps-opt-name">{t('settings.bengaliTitle', 'বাংলা (Bengali)')}</span>
                </div>
                {isBengali && (
                  <span className="ps-opt-badge">
                    ✓ {t('settings.selected', 'Selected')}
                  </span>
                )}
              </div>
              <p className="ps-opt-desc">
                {t('settings.bengaliDesc', 'Full Bengali language interface with localized healthcare terms.')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          2. DISPLAY & THEME SETTINGS
          ══════════════════════════════════════════════════════════════ */}
      <div className="ps-card">
        <div className="ps-card-header">
          <div className="ps-card-title-group">
            <div className="ps-card-icon emerald">
              {darkMode ? <Moon size={20} /> : <Sun size={20} />}
            </div>
            <div>
              <h3 className="ps-card-title">{isBengali ? 'থিম ও প্রদর্শন' : 'Theme & Display Appearance'}</h3>
              <p className="ps-card-subtitle">
                {isBengali ? 'আপনার ড্যাশবোর্ডের রঙের মোড নির্বাচন করুন।' : 'Toggle between high-clarity daylight and eye-friendly dark mode.'}
              </p>
            </div>
          </div>
        </div>

        <div className="ps-options-grid">
          <div
            className={`ps-option-card ${!darkMode ? 'selected' : ''}`}
            onClick={() => darkMode && onToggleDarkMode && onToggleDarkMode()}
            role="button"
            tabIndex={0}
          >
            <div className="ps-opt-top">
              <div className="ps-opt-label-group">
                <span className="ps-opt-emoji">☀️</span>
                <span className="ps-opt-name">{isBengali ? 'লাইট মোড' : 'Light Mode'}</span>
              </div>
              {!darkMode && <span className="ps-opt-badge">✓ Active</span>}
            </div>
            <p className="ps-opt-desc">
              {isBengali ? 'উজ্জ্বল ও সুস্পষ্ট দিনের থিম।' : 'Clean, crisp daylight theme recommended for general use.'}
            </p>
          </div>

          <div
            className={`ps-option-card ${darkMode ? 'selected' : ''}`}
            onClick={() => !darkMode && onToggleDarkMode && onToggleDarkMode()}
            role="button"
            tabIndex={0}
          >
            <div className="ps-opt-top">
              <div className="ps-opt-label-group">
                <span className="ps-opt-emoji">🌙</span>
                <span className="ps-opt-name">{isBengali ? 'ডার্ক মোড' : 'Dark Mode'}</span>
              </div>
              {darkMode && <span className="ps-opt-badge">✓ Active</span>}
            </div>
            <p className="ps-opt-desc">
              {isBengali ? 'চোখের জন্য আরামদায়ক রাতের থিম।' : 'Sleek, low-light theme ideal for night-time viewing.'}
            </p>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. NOTIFICATION PREFERENCES
          ══════════════════════════════════════════════════════════════ */}
      <div className="ps-card">
        <div className="ps-card-header">
          <div className="ps-card-title-group">
            <div className="ps-card-icon purple">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="ps-card-title">{isBengali ? 'বিজ্ঞপ্তি ও যোগাযোগ' : 'Notifications & Alerts'}</h3>
              <p className="ps-card-subtitle">
                {isBengali ? 'মেডিফাইন্ড কীভাবে আপনার স্বাস্থ্য সংক্রান্ত আপডেট পাঠাবে।' : 'Manage appointment reminders and urgent bed availability alerts.'}
              </p>
            </div>
          </div>
        </div>

        <div className="ps-toggle-row">
          <div className="ps-toggle-info">
            <strong>{isBengali ? 'অ্যাপয়েন্টমেন্ট রিমাইন্ডার' : 'Appointment Reminders & Status'}</strong>
            <span>{isBengali ? 'পরামর্শের সময়সূচি ও স্ট্যাটাস নোটিফিকেশন পান।' : 'Receive timely notifications before your doctor consultation.'}</span>
          </div>
          <button
            type="button"
            className={`ps-switch-btn ${notifAppts ? 'active' : ''}`}
            onClick={toggleNotifAppts}
            aria-label="Toggle appointment reminders"
          >
            <div className="ps-switch-thumb" />
          </button>
        </div>

        <div className="ps-toggle-row">
          <div className="ps-toggle-info">
            <strong>{isBengali ? 'জরুরি বেড ও ট্রমা সতর্কতা' : 'Emergency & Bed Availability Alerts'}</strong>
            <span>{isBengali ? 'নিকটস্থ আইসিইউ ও ট্রমা সেন্টারের গুরুত্বপূর্ণ আপডেট।' : 'Alerts for nearby ICU bed surges and 24/7 ambulance response.'}</span>
          </div>
          <button
            type="button"
            className={`ps-switch-btn ${notifEmergency ? 'active' : ''}`}
            onClick={toggleNotifEmergency}
            aria-label="Toggle emergency alerts"
          >
            <div className="ps-switch-thumb" />
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          4. ACCOUNT & PROFILE SHORTCUT
          ══════════════════════════════════════════════════════════════ */}
      <div className="ps-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="ps-card-icon blue">
            <User size={20} />
          </div>
          <div>
            <h4 style={{ margin: 0, fontSize: '0.95rem', color: 'var(--user-text, #0f172a)' }}>
              {user?.name ? `${user.name}` : (isBengali ? 'রোগীর প্রোফাইল' : 'Patient Profile')}
            </h4>
            <span style={{ fontSize: '0.78rem', color: 'var(--user-text-muted, #64748b)' }}>
              {user?.email || (isBengali ? 'ঠিকানা ও তথ্য আপডেট করুন' : 'Update health records, address & live GPS coordinates')}
            </span>
          </div>
        </div>

        {onNavigateProfile && (
          <button
            type="button"
            className="upf-photo-btn"
            onClick={onNavigateProfile}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 16px',
              fontSize: '0.82rem',
              fontWeight: 700,
              background: '#0284c7',
              color: '#ffffff',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
            }}
          >
            <span>{isBengali ? 'প্রোফাইল সম্পাদন করুন' : 'Edit Profile & Location'}</span>
            <ArrowRight size={15} />
          </button>
        )}
      </div>
    </div>
  );
};

export default PatientSettings;
