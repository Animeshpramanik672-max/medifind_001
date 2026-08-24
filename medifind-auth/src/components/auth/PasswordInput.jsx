import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * PasswordInput - input with show/hide toggle
 * @param {string} id
 * @param {string} name
 * @param {string} value
 * @param {function} onChange
 * @param {string} placeholder
 * @param {boolean} error
 * @param {boolean} isDoctor - uses green focus style
 * @param {string} autoComplete
 */
const PasswordInput = ({
  id,
  name,
  value,
  onChange,
  placeholder = 'Enter password',
  error = false,
  isDoctor = false,
  autoComplete = 'current-password',
  disabled = false,
  className = '',
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const inputClass = [
    'form-input',
    'has-icon-right',
    error ? 'error' : '',
    isDoctor ? 'Doctor-input' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="input-wrapper">
      <input
        id={id}
        name={name}
        type={showPassword ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClass}
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={error}
        {...props}
      />
      <button
        type="button"
        className="input-icon-right"
        onClick={() => setShowPassword((v) => !v)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        tabIndex={-1}
      >
        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
};

export default PasswordInput;
