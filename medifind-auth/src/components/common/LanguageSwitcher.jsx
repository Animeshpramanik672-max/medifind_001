import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import './LanguageSwitcher.css';

const LanguageSwitcher = ({ isFloating = false, className = '' }) => {
  const { language, setLanguage, isBengali, isEnglish } = useLanguage();

  const content = (
    <div className={`lang-switcher ${className}`} role="group" aria-label="Select Language">
      <span className="lang-icon" title="Language / ভাষা">
        <Globe size={14} color={isBengali ? '#0284c7' : '#0284c7'} />
      </span>
      <button
        type="button"
        className={`lang-btn ${isEnglish ? 'active' : ''}`}
        onClick={() => setLanguage('en')}
        title="English"
        aria-pressed={isEnglish}
      >
        English
      </button>
      <button
        type="button"
        className={`lang-btn ${isBengali ? 'active' : ''}`}
        onClick={() => setLanguage('bn')}
        title="বাংলা (Bengali)"
        aria-pressed={isBengali}
      >
        বাংলা
      </button>
    </div>
  );

  if (isFloating) {
    return <div className="lang-floating-widget">{content}</div>;
  }

  return content;
};

export default LanguageSwitcher;
