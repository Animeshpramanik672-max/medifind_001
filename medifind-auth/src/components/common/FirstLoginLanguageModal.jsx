import React, { useState } from 'react';
import { Globe, Check, ArrowRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './FirstLoginLanguageModal.css';

const FirstLoginLanguageModal = ({ isOpen, onClose, userName }) => {
  const { language, setLanguage, isBengali } = useLanguage();
  const [selectedLang, setSelectedLang] = useState(language || 'en');

  if (!isOpen) return null;

  const handleCardClick = (langCode) => {
    setSelectedLang(langCode);
    setLanguage(langCode);
  };

  const handleConfirm = () => {
    setLanguage(selectedLang);
    onClose(selectedLang);
  };

  const isBnSelected = selectedLang === 'bn';

  return (
    <div className="first-lang-overlay" role="dialog" aria-modal="true">
      <div className="first-lang-dialog">
        {/* Top Banner */}
        <div className="first-lang-top-banner">
          <div className="first-lang-top-icon">
            <Globe size={28} />
          </div>
          <h2 className="first-lang-title">
            {isBnSelected
              ? `স্বাগতম${userName ? `, ${userName}` : ''}!`
              : `Welcome${userName ? `, ${userName}` : ''}!`}
          </h2>
          <p className="first-lang-subtitle">
            {isBnSelected
              ? 'আপনার স্বাস্থ্য ড্যাশবোর্ড ব্যবহারের জন্য পছন্দের ভাষা নির্বাচন করুন।'
              : 'Please choose your preferred language for your healthcare portal.'}
          </p>
        </div>

        {/* Modal Body */}
        <div className="first-lang-body">
          <div className="first-lang-prompt">
            {isBnSelected ? 'ভাষা নির্বাচন করুন (Language Preference)' : 'Select Language (ভাষা পছন্দ)'}
          </div>

          <div className="first-lang-cards">
            {/* English Card */}
            <div
              className={`first-lang-card ${selectedLang === 'en' ? 'active' : ''}`}
              onClick={() => handleCardClick('en')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleCardClick('en')}
            >
              <div className="first-lang-card-left">
                <span className="first-lang-flag">🌐</span>
                <div className="first-lang-info">
                  <h4>English</h4>
                  <p>Standard medical terms, appointments & reports</p>
                </div>
              </div>
              <div className="first-lang-check">
                {selectedLang === 'en' && <Check size={16} />}
              </div>
            </div>

            {/* Bengali (বাংলা) Card */}
            <div
              className={`first-lang-card ${selectedLang === 'bn' ? 'active' : ''}`}
              onClick={() => handleCardClick('bn')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleCardClick('bn')}
            >
              <div className="first-lang-card-left">
                <span className="first-lang-flag">🗣️</span>
                <div className="first-lang-info">
                  <h4>বাংলা (Bengali)</h4>
                  <p>সম্পূর্ণ বাংলা ইন্টারফেস ও স্থানীয় স্বাস্থ্যসেবা সহায়তা</p>
                </div>
              </div>
              <div className="first-lang-check">
                {selectedLang === 'bn' && <Check size={16} />}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="first-lang-actions">
            <button
              type="button"
              className="first-lang-confirm-btn"
              onClick={handleConfirm}
            >
              <span>
                {isBnSelected
                  ? '✓ নির্বাচন নিশ্চিত করুন ও এগিয়ে যান'
                  : '✓ Continue to Dashboard'}
              </span>
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              className="first-lang-skip-btn"
              onClick={() => onClose(selectedLang)}
            >
              {isBnSelected ? 'পরে পরিবর্তন করব (Change later in Settings)' : 'I will change later in Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FirstLoginLanguageModal;
