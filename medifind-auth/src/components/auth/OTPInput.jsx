import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import './OTPInput.css';

/**
 * OTPInput - 6 separate boxes with auto-focus and animations
 */
const OTPInput = ({ value = '', onChange, error = false, disabled = false, onSuccess }) => {
  const inputs = useRef([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const OTP_LENGTH = 6;

  // Ensure value is always a 6-char string
  const otpArr = value.split('').concat(Array(OTP_LENGTH).fill('')).slice(0, OTP_LENGTH);

  useEffect(() => {
    const complete = otpArr.every(digit => digit !== '');
    if (complete && !isComplete) {
      setIsComplete(true);
      if (onSuccess) onSuccess();
    } else if (!complete && isComplete) {
      setIsComplete(false);
    }
  }, [value, isComplete, onSuccess, otpArr]);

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
      {otpArr.map((digit, index) => {
        const isActive = activeIndex === index && !disabled;
        const isFilled = digit !== '';
        
        return (
          <motion.div
            key={index}
            className={`otp-box-wrapper ${isActive ? 'active' : ''} ${isComplete ? 'complete' : ''}`}
            initial={{ scale: 1 }}
            animate={isComplete ? { scale: [1, 1.1, 1], transition: { delay: index * 0.05, duration: 0.3 } } : { scale: isActive ? 1.06 : 1 }}
          >
            {isActive && <div className="otp-border-animation" />}
            <input
              ref={(el) => (inputs.current[index] = el)}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              onFocus={(e) => {
                setActiveIndex(index);
                e.target.select();
              }}
              onBlur={() => setActiveIndex(-1)}
              className={`otp-input-box ${isFilled ? 'filled' : ''} ${error ? 'error' : ''}`}
              aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
              disabled={disabled}
              autoComplete="one-time-code"
            />
          </motion.div>
        );
      })}
    </div>
  );
};

export default OTPInput;
