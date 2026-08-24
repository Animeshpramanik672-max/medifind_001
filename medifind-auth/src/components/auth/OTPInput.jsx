import React, { useRef } from 'react';
import './OTPInput.css';

/**
 * OTPInput - 6 separate boxes with auto-focus and paste support
 */
const OTPInput = ({ value = '', onChange, error = false, disabled = false }) => {
  const inputs = useRef([]);
  const OTP_LENGTH = 6;

  // Ensure value is always a 6-char string
  const otpArr = value.split('').concat(Array(OTP_LENGTH).fill('')).slice(0, OTP_LENGTH);

  const handleChange = (index, e) => {
    const val = e.target.value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otpArr];
    newOtp[index] = val;
    const newValue = newOtp.join('');
    onChange(newValue);
    if (val && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!otpArr[index] && index > 0) {
        const newOtp = [...otpArr];
        newOtp[index - 1] = '';
        onChange(newOtp.join(''));
        inputs.current[index - 1]?.focus();
      } else {
        const newOtp = [...otpArr];
        newOtp[index] = '';
        onChange(newOtp.join(''));
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pasted) {
      onChange(pasted.padEnd(OTP_LENGTH, ''));
      const nextIndex = Math.min(pasted.length, OTP_LENGTH - 1);
      inputs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      className={`otp-input-group ${error ? 'otp-error' : ''}`}
      role="group"
      aria-label="OTP verification code"
    >
      {otpArr.map((digit, index) => (
        <input
          key={index}
          ref={(el) => (inputs.current[index] = el)}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={1}
          value={digit}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={`otp-input-box ${digit ? 'filled' : ''} ${error ? 'error' : ''}`}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          disabled={disabled}
          autoComplete="one-time-code"
        />
      ))}
    </div>
  );
};

export default OTPInput;
