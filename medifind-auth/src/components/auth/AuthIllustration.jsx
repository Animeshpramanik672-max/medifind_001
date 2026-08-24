import React from 'react';
import './AuthIllustration.css';

/**
 * AuthIllustration - SVG illustrations for left panels
 * type: 'user' | 'Doctor'
 */
const AuthIllustration = ({ type = 'user' }) => {
  if (type === 'Doctor') return <DoctorIllustration />;
  return <UserIllustration />;
};

const UserIllustration = () => (
  <div className="auth-illustration user-illustration" aria-hidden="true">
    <svg viewBox="0 0 380 300" xmlns="http://www.w3.org/2000/svg" className="illustration-svg">
      {/* Background circle */}
      <circle cx="190" cy="150" r="130" fill="rgba(255,255,255,0.06)" />
      <circle cx="190" cy="150" r="100" fill="rgba(255,255,255,0.05)" />

      {/* Hospital building */}
      <rect x="100" y="160" width="180" height="110" rx="8" fill="rgba(255,255,255,0.18)" />
      <rect x="130" y="140" width="120" height="130" rx="6" fill="rgba(255,255,255,0.22)" />

      {/* Cross symbol on building */}
      <rect x="173" y="160" width="14" height="40" rx="3" fill="rgba(37,99,235,0.5)" />
      <rect x="160" y="173" width="40" height="14" rx="3" fill="rgba(37,99,235,0.5)" />

      {/* Doors */}
      <rect x="170" y="235" width="20" height="35" rx="4" fill="rgba(255,255,255,0.35)" />

      {/* Windows */}
      <rect x="140" y="165" width="22" height="22" rx="4" fill="rgba(255,255,255,0.3)" />
      <rect x="218" y="165" width="22" height="22" rx="4" fill="rgba(255,255,255,0.3)" />
      <rect x="140" y="200" width="22" height="22" rx="4" fill="rgba(255,255,255,0.3)" />
      <rect x="218" y="200" width="22" height="22" rx="4" fill="rgba(255,255,255,0.3)" />

      {/* Ambulance */}
      <rect x="48" y="218" width="68" height="36" rx="6" fill="rgba(255,255,255,0.2)" />
      <rect x="48" y="218" width="24" height="36" rx="6" fill="rgba(255,255,255,0.12)" />
      <circle cx="63" cy="256" r="9" fill="rgba(255,255,255,0.25)" />
      <circle cx="63" cy="256" r="5" fill="rgba(255,255,255,0.18)" />
      <circle cx="100" cy="256" r="9" fill="rgba(255,255,255,0.25)" />
      <circle cx="100" cy="256" r="5" fill="rgba(255,255,255,0.18)" />
      <rect x="62" y="228" width="10" height="16" rx="2" fill="rgba(37,99,235,0.45)" />
      <rect x="57" y="233" width="20" height="6" rx="2" fill="rgba(37,99,235,0.45)" />

      {/* Doctor figure */}
      <circle cx="285" cy="155" r="22" fill="rgba(255,255,255,0.25)" />
      <circle cx="285" cy="148" r="12" fill="rgba(255,255,255,0.35)" />
      <path d="M265 185 Q285 175 305 185 L308 220 L262 220 Z" fill="rgba(255,255,255,0.22)" />
      {/* Stethoscope */}
      <path d="M279 168 Q272 175 272 183 Q272 190 280 190" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="280" cy="192" r="4" fill="rgba(255,255,255,0.5)" />

      {/* Floating card - appointment */}
      <rect x="40" y="120" width="100" height="56" rx="10" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <circle cx="60" cy="145" r="12" fill="rgba(255,255,255,0.2)" />
      <rect x="79" y="136" width="50" height="8" rx="3" fill="rgba(255,255,255,0.3)" />
      <rect x="79" y="150" width="35" height="6" rx="3" fill="rgba(255,255,255,0.2)" />
      {/* Heart icon in card */}
      <path d="M57 142 Q55 140 53 142 Q51 144 57 149 Q63 144 61 142 Q59 140 57 142" fill="rgba(239,68,68,0.7)" />

      {/* Floating card - health */}
      <rect x="245" y="90" width="96" height="48" rx="10" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <rect x="258" y="104" width="70" height="7" rx="3" fill="rgba(255,255,255,0.3)" />
      <rect x="258" y="117" width="50" height="6" rx="3" fill="rgba(255,255,255,0.2)" />

      {/* Stars / sparkles */}
      <circle cx="190" cy="55" r="4" fill="rgba(255,255,255,0.4)" />
      <circle cx="155" cy="78" r="2.5" fill="rgba(255,255,255,0.3)" />
      <circle cx="230" cy="65" r="3" fill="rgba(255,255,255,0.35)" />
    </svg>
  </div>
);

const DoctorIllustration = () => (
  <div className="auth-illustration Doctor-illustration" aria-hidden="true">
    <svg viewBox="0 0 380 300" xmlns="http://www.w3.org/2000/svg" className="illustration-svg">
      {/* Background elements */}
      <circle cx="190" cy="150" r="130" fill="rgba(255,255,255,0.04)" />
      <circle cx="190" cy="150" r="90" fill="rgba(255,255,255,0.03)" />

      {/* Dashboard screen */}
      <rect x="80" y="80" width="220" height="150" rx="12" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
      <rect x="80" y="80" width="220" height="28" rx="12" fill="rgba(255,255,255,0.12)" />
      <circle cx="98" cy="94" r="5" fill="rgba(239,68,68,0.6)" />
      <circle cx="114" cy="94" r="5" fill="rgba(251,191,36,0.6)" />
      <circle cx="130" cy="94" r="5" fill="rgba(34,197,94,0.6)" />

      {/* Chart bars */}
      <rect x="105" y="165" width="18" height="45" rx="4" fill="rgba(22,163,74,0.6)" />
      <rect x="130" y="148" width="18" height="62" rx="4" fill="rgba(22,163,74,0.7)" />
      <rect x="155" y="155" width="18" height="55" rx="4" fill="rgba(22,163,74,0.55)" />
      <rect x="180" y="138" width="18" height="72" rx="4" fill="rgba(22,163,74,0.75)" />
      <rect x="205" y="150" width="18" height="60" rx="4" fill="rgba(22,163,74,0.6)" />
      <rect x="230" y="143" width="18" height="67" rx="4" fill="rgba(22,163,74,0.65)" />
      <rect x="255" y="158" width="18" height="52" rx="4" fill="rgba(22,163,74,0.5)" />

      {/* Line chart overlay */}
      <polyline
        points="114,155 139,140 164,147 189,130 214,142 239,135 264,148"
        fill="none"
        stroke="rgba(255,255,255,0.5)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="189" cy="130" r="4" fill="rgba(255,255,255,0.8)" />

      {/* Shield icon - floating */}
      <rect x="310" y="100" width="52" height="64" rx="10" fill="rgba(22,163,74,0.2)" stroke="rgba(22,163,74,0.4)" strokeWidth="1.5" />
      <path d="M336 115 Q328 117 328 126 Q328 136 336 140 Q344 136 344 126 Q344 117 336 115Z" fill="rgba(22,163,74,0.6)" />
      <path d="M332 129 L335 132 L341 124" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* Users icon - floating */}
      <rect x="18" y="115" width="54" height="60" rx="10" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.15)" strokeWidth="1.5" />
      <circle cx="38" cy="137" r="8" fill="rgba(255,255,255,0.3)" />
      <path d="M24 162 Q38 155 52 162" stroke="rgba(255,255,255,0.4)" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="52" cy="140" r="6" fill="rgba(255,255,255,0.2)" />
      <path d="M40 162 Q52 157 64 162" stroke="rgba(255,255,255,0.25)" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* Stats pills */}
      <rect x="98" y="246" width="80" height="24" rx="12" fill="rgba(22,163,74,0.25)" stroke="rgba(22,163,74,0.4)" strokeWidth="1" />
      <text x="138" y="262" textAnchor="middle" fill="rgba(255,255,255,0.8)" fontSize="10" fontWeight="600">+24% Users</text>

      <rect x="200" y="246" width="84" height="24" rx="12" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      <text x="242" y="262" textAnchor="middle" fill="rgba(255,255,255,0.7)" fontSize="10" fontWeight="500">1,248 Bookings</text>

      {/* Dots */}
      <circle cx="190" cy="46" r="4" fill="rgba(22,163,74,0.5)" />
      <circle cx="160" cy="62" r="2.5" fill="rgba(255,255,255,0.3)" />
      <circle cx="225" cy="55" r="3" fill="rgba(255,255,255,0.25)" />
    </svg>
  </div>
);

export default AuthIllustration;
