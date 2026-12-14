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
  MapPin,
  Clock,
  Calendar,
  Layers,
  FileText,
  Lock,
  Phone,
  Mail,
  Heart,
  Check,
  Smartphone,
  AlertCircle
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './PatientSettings.css';

const PatientSettings = ({ user, onNavigateProfile, darkMode, onToggleDarkMode }) => {
  const { language, setLanguage, isEnglish, isBengali, t } = useLanguage();
  const [activeTab, setActiveTab] = useState('language');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Notification Preferences state (persisted in localStorage)
  const [notifAppts, setNotifAppts] = useState(() => {
    return localStorage.getItem('medifind_pref_appts') !== 'false';
  });
  const [notifEmergency, setNotifEmergency] = useState(() => {
    return localStorage.getItem('medifind_pref_emer') !== 'false';
  });
  const [notifTips, setNotifTips] = useState(() => {
    return localStorage.getItem('medifind_pref_tips') !== 'false';
  });
  const [notifEmail, setNotifEmail] = useState(() => {
    return localStorage.getItem('medifind_pref_email') !== 'false';
  });

  const showFeedback = (msg) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 3000);
  };

  const handleLanguageChange = (langCode) => {
    if (language === langCode) return;
    setLanguage(langCode);
    showFeedback(
      langCode === 'bn'
        ? 'ভাষা সফলভাবে বাংলায় পরিবর্তন করা হয়েছে'
        : 'Language successfully updated to English'
    );
  };

  const toggleNotifAppts = () => {
    const nextVal = !notifAppts;
    setNotifAppts(nextVal);
    localStorage.setItem('medifind_pref_appts', String(nextVal));
    showFeedback(isBengali ? 'পছন্দ সংরক্ষিত হয়েছে' : 'Preferences saved');
  };

  const toggleNotifEmergency = () => {
    const nextVal = !notifEmergency;
    setNotifEmergency(nextVal);
    localStorage.setItem('medifind_pref_emer', String(nextVal));
    showFeedback(isBengali ? 'পছন্দ সংরক্ষিত হয়েছে' : 'Preferences saved');
  };

  const toggleNotifTips = () => {
    const nextVal = !notifTips;
    setNotifTips(nextVal);
    localStorage.setItem('medifind_pref_tips', String(nextVal));
    showFeedback(isBengali ? 'পছন্দ সংরক্ষিত হয়েছে' : 'Preferences saved');
  };

  const toggleNotifEmail = () => {
    const nextVal = !notifEmail;
    setNotifEmail(nextVal);
    localStorage.setItem('medifind_pref_email', String(nextVal));
    showFeedback(isBengali ? 'পছন্দ সংরক্ষিত হয়েছে' : 'Preferences saved');
  };

  const tabs = [
    {
      id: 'language',
      icon: Globe,
      label: t('settings.tabLanguage', isBengali ? 'ভাষা ও অঞ্চল' : 'Language & Region'),
      badge: isBengali ? 'বাংলা' : 'EN'
    },
    {
      id: 'appearance',
      icon: darkMode ? Moon : Sun,
      label: t('settings.tabAppearance', isBengali ? 'থিম ও প্রদর্শন' : 'Theme & Display'),
      badge: darkMode ? (isBengali ? 'ডার্ক' : 'Dark') : (isBengali ? 'লাইট' : 'Light')
    },
    {
      id: 'notifications',
      icon: Bell,
      label: t('settings.tabNotifications', isBengali ? 'বিজ্ঞপ্তি ও সতর্কতা' : 'Notifications'),
      badge: notifEmergency ? (isBengali ? 'সক্রিয়' : 'Active') : null
    },
    {
      id: 'account',
      icon: User,
      label: t('settings.tabAccount', isBengali ? 'অ্যাকাউন্ট ও নিরাপত্তা' : 'Account & Security')
    }
  ];

  return (
    <div className="patient-settings-container">
      {/* ── Header ── */}
      <div className="ps-header">
        <div className="ps-header-main">
          <div className="ps-header-icon">
            <Settings size={28} />
          </div>
          <div className="ps-header-text">
            <h2>{t('nav.settings', isBengali ? 'সেটিংস ও পছন্দসমূহ' : 'Settings & Preferences')}</h2>
            <p>
              {isBengali
                ? 'আপনার ভাষা, থিম, বিজ্ঞপ্তি এবং অ্যাকাউন্ট সংক্রান্ত সমস্ত সেটিংস এক জায়গায় পরিচালনা করুন।'
                : 'Manage your portal language, appearance, notifications, and patient profile in one place.'}
            </p>
          </div>
        </div>

        {feedbackMsg && (
          <div className="ps-feedback-toast">
            <CheckCircle2 size={16} />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </div>

      {/* ── Modern Navigation Tabs ── */}
      <div className="ps-nav-tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`ps-tab-btn ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={18} className="ps-tab-icon" />
              <span className="ps-tab-label">{tab.label}</span>
              {tab.badge && <span className="ps-tab-badge">{tab.badge}</span>}
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════════════════
          TAB 1: LANGUAGE & REGIONAL SETTINGS
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'language' && (
        <div className="ps-tab-content animate-fade-in">
          {/* Main Language Choice Card */}
          <div className="ps-card">
            <div className="ps-card-header">
              <div className="ps-card-title-group">
                <div className="ps-card-icon blue">
                  <Globe size={22} />
                </div>
                <div>
                  <h3 className="ps-card-title">
                    {t('settings.title', isBengali ? 'পছন্দের ভাষা নির্বাচন' : 'Interface Language')}
                  </h3>
                  <p className="ps-card-subtitle">
                    {t(
                      'settings.desc',
                      isBengali
                        ? 'মেডিফাইন্ড ইন্টারফেসের জন্য আপনার পছন্দের ভাষা নির্বাচন করুন। তাত্ক্ষণিকভাবে পরিবর্তন প্রয়োগ হবে।'
                        : 'Select your preferred language for the MediFind patient portal. Changes apply immediately.'
                    )}
                  </p>
                </div>
              </div>

              <span className="ps-status-pill">
                <Sparkles size={14} />
                <span>
                  {t('settings.currentLang', isBengali ? 'বর্তমান সক্রিয় ভাষা' : 'Active Language')}:{' '}
                  <strong>{isBengali ? 'বাংলা (Bengali)' : 'English (US/UK)'}</strong>
                </span>
              </span>
            </div>

            <div className="ps-options-grid">
              {/* English Card */}
              <div
                className={`ps-lang-card ${isEnglish ? 'selected' : ''}`}
                onClick={() => handleLanguageChange('en')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleLanguageChange('en')}
              >
                <div className="ps-lang-top">
                  <div className="ps-lang-flag-box">
                    <span className="ps-lang-flag">🌐</span>
                    <div>
                      <h4 className="ps-lang-title">English</h4>
                      <span className="ps-lang-native">International Standard</span>
                    </div>
                  </div>
                  {isEnglish ? (
                    <span className="ps-active-check">
                      <Check size={14} /> {t('settings.selected', 'Selected')}
                    </span>
                  ) : (
                    <span className="ps-switch-action">
                      {t('settings.selectBtn', 'Switch')} &rarr;
                    </span>
                  )}
                </div>

                <p className="ps-lang-desc">
                  {t(
                    'settings.englishDesc',
                    'Standard medical English interface with international clinical terminology, hospital units, and prescription formats.'
                  )}
                </p>

                <div className="ps-lang-preview-chips">
                  <span>Doctors</span>
                  <span>Hospital Beds</span>
                  <span>Appointments</span>
                  <span>Emergency 24/7</span>
                </div>
              </div>

              {/* Bengali (বাংলা) Card */}
              <div
                className={`ps-lang-card ${isBengali ? 'selected' : ''}`}
                onClick={() => handleLanguageChange('bn')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleLanguageChange('bn')}
              >
                <div className="ps-lang-top">
                  <div className="ps-lang-flag-box">
                    <span className="ps-lang-flag">🗣️</span>
                    <div>
                      <h4 className="ps-lang-title">বাংলা (Bengali)</h4>
                      <span className="ps-lang-native">পশ্চিমবঙ্গ ও আঞ্চলিক স্বাস্থ্যসেবা</span>
                    </div>
                  </div>
                  {isBengali ? (
                    <span className="ps-active-check">
                      <Check size={14} /> {t('settings.selected', 'নির্বাচিত')}
                    </span>
                  ) : (
                    <span className="ps-switch-action">
                      {t('settings.selectBtn', 'নির্বাচন করুন')} &rarr;
                    </span>
                  )}
                </div>

                <p className="ps-lang-desc">
                  {t(
                    'settings.bengaliDesc',
                    'সম্পূর্ণ বাংলা ভাষা ইন্টারফেস। ডাক্তার খোঁজা, লাইভ শয্যা বুকিং, অ্যাপয়েন্টমেন্ট এবং জরুরি সেবা সহজে মাতৃভাষায় পরিচালনা করুন।'
                  )}
                </p>

                <div className="ps-lang-preview-chips">
                  <span>ডাক্তার খুঁজুন</span>
                  <span>হাসপাতাল ও শয্যা</span>
                  <span>আমার অ্যাপয়েন্টমেন্ট</span>
                  <span>জরুরি সেবা</span>
                </div>
              </div>
            </div>
          </div>

          {/* Regional Standards Card */}
          <div className="ps-card">
            <div className="ps-card-header">
              <div className="ps-card-title-group">
                <div className="ps-card-icon emerald">
                  <MapPin size={22} />
                </div>
                <div>
                  <h3 className="ps-card-title">
                    {t('settings.regionTitle', isBengali ? 'আঞ্চলিক মানদণ্ড ও অবস্থান' : 'Regional Standards & Location')}
                  </h3>
                  <p className="ps-card-subtitle">
                    {t(
                      'settings.regionDesc',
                      isBengali
                        ? 'আপনার ভৌগোলিক অবস্থান ও সময় অঞ্চল অনুযায়ী মানদণ্ড।'
                        : 'Default localization configurations based on your geographic location.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="ps-meta-grid">
              <div className="ps-meta-item">
                <div className="ps-meta-icon">
                  <MapPin size={18} />
                </div>
                <div className="ps-meta-body">
                  <span className="ps-meta-label">
                    {t('settings.location', isBengali ? 'অঞ্চল ও স্বাস্থ্য বলয়' : 'Region & Medical District')}
                  </span>
                  <strong>West Bengal, India (ভারত)</strong>
                  <small>Barasat, Kolkata, North 24 Parganas</small>
                </div>
              </div>

              <div className="ps-meta-item">
                <div className="ps-meta-icon">
                  <Clock size={18} />
                </div>
                <div className="ps-meta-body">
                  <span className="ps-meta-label">
                    {t('settings.timezone', isBengali ? 'সময় অঞ্চল (Timezone)' : 'System Timezone')}
                  </span>
                  <strong>IST (UTC +05:30)</strong>
                  <small>Indian Standard Time</small>
                </div>
              </div>

              <div className="ps-meta-item">
                <div className="ps-meta-icon">
                  <Calendar size={18} />
                </div>
                <div className="ps-meta-body">
                  <span className="ps-meta-label">
                    {t('settings.dateFormat', isBengali ? 'তারিখের বিন্যাস' : 'Date Format')}
                  </span>
                  <strong>DD / MM / YYYY</strong>
                  <small>Example: 30/08/2026</small>
                </div>
              </div>

              <div className="ps-meta-item">
                <div className="ps-meta-icon">
                  <Layers size={18} />
                </div>
                <div className="ps-meta-body">
                  <span className="ps-meta-label">
                    {isBengali ? 'মুদ্রা ও পরিমাপ' : 'Currency & Metrics'}
                  </span>
                  <strong>₹ INR (ভারতীয় রুপি) / কিমি (km)</strong>
                  <small>Distance calculated in Kilometers</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 2: APPEARANCE & THEME
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'appearance' && (
        <div className="ps-tab-content animate-fade-in">
          <div className="ps-card">
            <div className="ps-card-header">
              <div className="ps-card-title-group">
                <div className="ps-card-icon purple">
                  {darkMode ? <Moon size={22} /> : <Sun size={22} />}
                </div>
                <div>
                  <h3 className="ps-card-title">
                    {isBengali ? 'ইন্টারফেস থিম ও প্রদর্শন' : 'Theme & Display Appearance'}
                  </h3>
                  <p className="ps-card-subtitle">
                    {isBengali
                      ? 'দিনের কাজের জন্য উজ্জ্বল লাইট মোড অথবা চোখের আরামের জন্য ডার্ক মোড নির্বাচন করুন।'
                      : 'Customize visual appearance for optimal contrast and eye comfort during day or night.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="ps-options-grid">
              {/* Light Mode */}
              <div
                className={`ps-theme-card ${!darkMode ? 'selected' : ''}`}
                onClick={() => darkMode && onToggleDarkMode && onToggleDarkMode()}
                role="button"
                tabIndex={0}
              >
                <div className="ps-theme-preview light-preview">
                  <div className="ps-preview-nav">
                    <div className="ps-preview-dot blue" />
                    <div className="ps-preview-line short" />
                    <div className="ps-preview-line" />
                  </div>
                  <div className="ps-preview-content">
                    <div className="ps-preview-card" />
                    <div className="ps-preview-card" />
                  </div>
                </div>

                <div className="ps-opt-top">
                  <div className="ps-opt-label-group">
                    <span className="ps-opt-emoji">☀️</span>
                    <span className="ps-opt-name">{isBengali ? 'লাইট মোড (উজ্জ্বল)' : 'Light Mode'}</span>
                  </div>
                  {!darkMode && <span className="ps-active-check"><Check size={14} /> Active</span>}
                </div>
                <p className="ps-opt-desc">
                  {isBengali
                    ? 'উজ্জ্বল ও সুস্পষ্ট দিনের থিম। প্রেসক্রিপশন ও রিপোর্ট সহজে পড়ার উপযোগী।'
                    : 'Crisp, high-contrast daylight theme recommended for general daytime viewing.'}
                </p>
              </div>

              {/* Dark Mode */}
              <div
                className={`ps-theme-card ${darkMode ? 'selected' : ''}`}
                onClick={() => !darkMode && onToggleDarkMode && onToggleDarkMode()}
                role="button"
                tabIndex={0}
              >
                <div className="ps-theme-preview dark-preview">
                  <div className="ps-preview-nav">
                    <div className="ps-preview-dot blue" />
                    <div className="ps-preview-line short" />
                    <div className="ps-preview-line" />
                  </div>
                  <div className="ps-preview-content">
                    <div className="ps-preview-card" />
                    <div className="ps-preview-card" />
                  </div>
                </div>

                <div className="ps-opt-top">
                  <div className="ps-opt-label-group">
                    <span className="ps-opt-emoji">🌙</span>
                    <span className="ps-opt-name">{isBengali ? 'ডার্ক মোড (রাতের থিম)' : 'Dark Mode'}</span>
                  </div>
                  {darkMode && <span className="ps-active-check"><Check size={14} /> Active</span>}
                </div>
                <p className="ps-opt-desc">
                  {isBengali
                    ? 'চোখের জন্য আরামদায়ক রাতের থিম। কম আলোয় ব্যবহারের জন্য আদর্শ।'
                    : 'Low-light dark theme engineered to reduce glare and eye strain at night.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 3: NOTIFICATIONS & ALERTS
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'notifications' && (
        <div className="ps-tab-content animate-fade-in">
          <div className="ps-card">
            <div className="ps-card-header">
              <div className="ps-card-title-group">
                <div className="ps-card-icon purple">
                  <Bell size={22} />
                </div>
                <div>
                  <h3 className="ps-card-title">
                    {isBengali ? 'বিজ্ঞপ্তি ও যোগাযোগ পছন্দ' : 'Notification Preferences'}
                  </h3>
                  <p className="ps-card-subtitle">
                    {isBengali
                      ? 'ডাক্তার অ্যাপয়েন্টমেন্ট, জরুরি বেড সতর্কতা ও স্বাস্থ্য আপডেটের নোটিফিকেশন নিয়ন্ত্রণ করুন।'
                      : 'Choose how and when MediFind communicates critical medical alerts and appointment updates.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="ps-toggles-list">
              {/* Appointments */}
              <div className="ps-toggle-row">
                <div className="ps-toggle-icon">
                  <Calendar size={18} />
                </div>
                <div className="ps-toggle-info">
                  <strong>
                    {t('settings.notifAppts', isBengali ? 'ডাক্তার অ্যাপয়েন্টমেন্টের অনুস্মারক' : 'Doctor Consultation Reminders')}
                  </strong>
                  <span>
                    {isBengali
                      ? 'পরামর্শের ১ ঘণ্টা আগে সময়সূচি ও ডাক্তারের ক্লিনিক স্ট্যাটাস নোটিফিকেশন পান।'
                      : 'Receive timely notifications before your consultation and doctor room queue status.'}
                  </span>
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

              {/* Emergency & Beds */}
              <div className="ps-toggle-icon-wrap">
                <div className="ps-toggle-row">
                  <div className="ps-toggle-icon alert">
                    <AlertCircle size={18} />
                  </div>
                  <div className="ps-toggle-info">
                    <strong>
                      {t('settings.notifEmergency', isBengali ? 'জরুরি বেড ও ট্রমা সতর্কতা' : 'Urgent ICU & Hospital Bed Availability')}
                    </strong>
                    <span>
                      {isBengali
                        ? 'নিকটস্থ আইসিইউ শয্যা ও ২৪/৭ জরুরি অ্যাম্বুলেন্স সংক্রান্ত গুরুত্বপূর্ণ সতর্কতা।'
                        : 'High-priority real-time alerts when intensive care or emergency beds open in your area.'}
                    </span>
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

              {/* Health Tips */}
              <div className="ps-toggle-row">
                <div className="ps-toggle-icon green">
                  <Heart size={18} />
                </div>
                <div className="ps-toggle-info">
                  <strong>
                    {t('settings.notifTips', isBengali ? 'দৈনন্দিন স্বাস্থ্য পরামর্শ ও ফলো-আপ' : 'Preventative Care & Follow-up Guidance')}
                  </strong>
                  <span>
                    {isBengali
                      ? 'চিকিৎসকদের কাছ থেকে স্বাস্থ্য টিপস এবং প্রেসক্রিপশনের পরবর্তী ফলো-আপ অনুস্মারক।'
                      : 'Personalized recovery advice and medication schedule reminders from your physicians.'}
                  </span>
                </div>
                <button
                  type="button"
                  className={`ps-switch-btn ${notifTips ? 'active' : ''}`}
                  onClick={toggleNotifTips}
                  aria-label="Toggle health tips"
                >
                  <div className="ps-switch-thumb" />
                </button>
              </div>

              {/* Email Notifications */}
              <div className="ps-toggle-row">
                <div className="ps-toggle-icon">
                  <Mail size={18} />
                </div>
                <div className="ps-toggle-info">
                  <strong>
                    {t('settings.notifEmail', isBengali ? 'ইমেইল রিপোর্ট ও ডিজিটাল রশিদ' : 'Email Health Reports & Receipts')}
                  </strong>
                  <span>
                    {isBengali
                      ? 'অ্যাপয়েন্টমেন্ট নিশ্চিতকরণ ও ডাক্তার প্রেসক্রিপশনের কপি আপনার ইমেইলে পান।'
                      : 'Digital copies of prescriptions, booking receipts, and lab recommendations sent to your inbox.'}
                  </span>
                </div>
                <button
                  type="button"
                  className={`ps-switch-btn ${notifEmail ? 'active' : ''}`}
                  onClick={toggleNotifEmail}
                  aria-label="Toggle email notifications"
                >
                  <div className="ps-switch-thumb" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 4: ACCOUNT & SECURITY
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === 'account' && (
        <div className="ps-tab-content animate-fade-in">
          {/* Patient Profile Snapshot Card */}
          <div className="ps-card">
            <div className="ps-card-header">
              <div className="ps-card-title-group">
                <div className="ps-card-icon blue">
                  <User size={22} />
                </div>
                <div>
                  <h3 className="ps-card-title">
                    {isBengali ? 'রোগীর প্রোফাইল বিবরণ' : 'Patient Profile Overview'}
                  </h3>
                  <p className="ps-card-subtitle">
                    {isBengali
                      ? 'আপনার প্রাথমিক তথ্য ও জরুরি পরিচিতি পর্যালোচনা করুন।'
                      : 'Review your registered demographic details, contact numbers, and health records.'}
                  </p>
                </div>
              </div>

              {onNavigateProfile && (
                <button
                  type="button"
                  className="ps-edit-profile-btn"
                  onClick={onNavigateProfile}
                >
                  <span>{t('settings.editProfile', isBengali ? 'সম্পূর্ণ প্রোফাইল সম্পাদনা' : 'Edit Full Profile')}</span>
                  <ArrowRight size={16} />
                </button>
              )}
            </div>

            <div className="ps-profile-preview-box">
              <img
                className="ps-profile-avatar"
                src={
                  user?.profilePhoto ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=0284c7&color=fff`
                }
                alt={user?.name || 'User'}
              />
              <div className="ps-profile-details">
                <h4>{user?.name || (isBengali ? 'রোগীর নাম' : 'Registered Patient')}</h4>
                <div className="ps-profile-badges">
                  <span className="ps-badge-pill green">
                    <CheckCircle2 size={13} /> {isBengali ? 'যাচাইকৃত রোগী' : 'Verified Patient'}
                  </span>
                  {user?.bloodGroup && (
                    <span className="ps-badge-pill red">
                      🩸 {user.bloodGroup}
                    </span>
                  )}
                  {user?.gender && (
                    <span className="ps-badge-pill gray">
                      {user.gender}
                    </span>
                  )}
                </div>
                <div className="ps-profile-contact-row">
                  {user?.email && (
                    <span>
                      <Mail size={13} /> {user.email}
                    </span>
                  )}
                  {user?.phone && (
                    <span>
                      <Phone size={13} /> {user.phone}
                    </span>
                  )}
                  {user?.address && (
                    <span>
                      <MapPin size={13} /> {user.address}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Security & Health Data Privacy */}
          <div className="ps-card">
            <div className="ps-card-header">
              <div className="ps-card-title-group">
                <div className="ps-card-icon emerald">
                  <Shield size={22} />
                </div>
                <div>
                  <h3 className="ps-card-title">
                    {t('settings.accountSecurity', isBengali ? 'নিরাপত্তা ও ডেটা সুরক্ষা' : 'Security & Medical Data Protection')}
                  </h3>
                  <p className="ps-card-subtitle">
                    {isBengali
                      ? 'আপনার স্বাস্থ্য তথ্য এনক্রিপ্ট করা ও সুরক্ষিত।'
                      : 'End-to-end medical privacy compliant with digital health record protocols.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="ps-meta-grid">
              <div className="ps-meta-item">
                <div className="ps-meta-icon green">
                  <Lock size={18} />
                </div>
                <div className="ps-meta-body">
                  <span className="ps-meta-label">{isBengali ? 'লগইন প্রমাণীকরণ' : 'Authentication'}</span>
                  <strong>{isBengali ? 'সুরক্ষিত পাসওয়ার্ড ও টোকেন' : 'Secure JWT Session Active'}</strong>
                  <small>{isBengali ? 'লগইন সেশন এনক্রিপ্ট করা' : '256-bit TLS encrypted'}</small>
                </div>
              </div>

              <div className="ps-meta-item">
                <div className="ps-meta-icon blue">
                  <Shield size={18} />
                </div>
                <div className="ps-meta-body">
                  <span className="ps-meta-label">{isBengali ? 'স্বাস্থ্য রেকর্ড সুরক্ষা' : 'Health Privacy'}</span>
                  <strong>{isBengali ? 'শুধুমাত্র অনুমোদিত ডাক্তার' : 'Doctor-Only Access'}</strong>
                  <small>{isBengali ? 'আপনার প্রেসক্রিপশন সংরক্ষিত' : 'Encrypted patient records'}</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientSettings;
