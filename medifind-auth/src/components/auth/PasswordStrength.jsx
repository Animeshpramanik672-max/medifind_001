import React, { useMemo } from 'react';
import './PasswordStrength.css';

const checkPassword = (password) => {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const passed = Object.values(checks).filter(Boolean).length;
  let strength = 'weak';
  if (passed >= 5) strength = 'strong';
  else if (passed >= 3) strength = 'medium';
  return { checks, passed, strength };
};

const PasswordStrength = ({ password, isDoctor = false }) => {
  const { checks, passed, strength } = useMemo(() => checkPassword(password), [password]);

  if (!password) return null;

  const strengthLabel = {
    weak: 'Weak',
    medium: 'Medium',
    strong: 'Strong',
  }[strength];

  const requirements = [
    { key: 'length', label: 'At least 8 characters' },
    { key: 'uppercase', label: 'One uppercase letter' },
    { key: 'lowercase', label: 'One lowercase letter' },
    { key: 'number', label: 'One number' },
    { key: 'special', label: 'One special character' },
  ];

  return (
    <div className="password-strength" aria-live="polite">
      <div className="strength-bars">
        {[1, 2, 3, 4, 5].map((bar) => (
          <div
            key={bar}
            className={`strength-bar ${bar <= passed ? `strength-${strength}` : ''}`}
          />
        ))}
        <span className={`strength-label strength-label-${strength}`}>{strengthLabel}</span>
      </div>
      <ul className="strength-requirements" aria-label="Password requirements">
        {requirements.map(({ key, label }) => (
          <li
            key={key}
            className={`requirement-item ${checks[key] ? 'met' : 'unmet'}`}
          >
            <span className="requirement-icon" aria-hidden="true">
              {checks[key] ? '✓' : '○'}
            </span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
};

export { checkPassword };
export default PasswordStrength;
