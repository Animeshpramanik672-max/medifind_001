/**
 * Validation utilities for MediFind auth forms
 */

export const validateEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !email.trim()) return 'Email address is required.';
  if (!re.test(email.trim())) return 'Please enter a valid email address.';
  return '';
};

export const validatePassword = (password) => {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  return '';
};

export const validateStrongPassword = (password) => {
  const base = validatePassword(password);
  if (base) return base;
  if (!/[A-Z]/.test(password)) return 'Password must include at least one uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must include at least one lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include at least one special character.';
  return '';
};

export const validatePasswordMatch = (password, confirm) => {
  if (!confirm) return 'Please confirm your password.';
  if (password !== confirm) return 'Passwords do not match.';
  return '';
};

export const validateFullName = (name) => {
  if (!name || !name.trim()) return 'Full name is required.';
  if (name.trim().length < 2) return 'Please enter your full name.';
  return '';
};

export const validatePhone = (phone) => {
  const re = /^[+]?[\d\s\-()]{7,15}$/;
  if (!phone || !phone.trim()) return 'Phone number is required.';
  if (!re.test(phone.trim())) return 'Please enter a valid phone number.';
  return '';
};

export const validateDOB = (dob) => {
  if (!dob) return 'Date of birth is required.';
  const date = new Date(dob);
  const today = new Date();
  if (isNaN(date.getTime())) return 'Please enter a valid date.';
  if (date >= today) return 'Date of birth must be in the past.';
  const age = today.getFullYear() - date.getFullYear();
  if (age > 120) return 'Please enter a valid date of birth.';
  return '';
};

export const validateOTP = (otp) => {
  if (!otp || otp.replace(/\D/g, '').length < 6) return 'Please enter the 6-digit verification code.';
  return '';
};

export const validateRequired = (value, fieldName = 'This field') => {
  if (!value || !String(value).trim()) return `${fieldName} is required.`;
  return '';
};

/**
 * Validate entire registration form
 * Returns { isValid: boolean, errors: Record<string, string> }
 */
export const validateRegisterForm = (values) => {
  const errors = {};
  errors.fullName = validateFullName(values.fullName);
  errors.email = validateEmail(values.email);
  errors.phone = validatePhone(values.phone);
  errors.dob = validateDOB(values.dob);
  errors.password = validateStrongPassword(values.password);
  errors.confirmPassword = validatePasswordMatch(values.password, values.confirmPassword);
  if (!values.terms) errors.terms = 'You must accept the Terms & Conditions.';

  // Remove empty errors
  Object.keys(errors).forEach((k) => { if (!errors[k]) delete errors[k]; });
  return { isValid: Object.keys(errors).length === 0, errors };
};

export const validateLoginForm = (values) => {
  const errors = {};
  errors.email = validateEmail(values.email);
  errors.password = validatePassword(values.password);
  Object.keys(errors).forEach((k) => { if (!errors[k]) delete errors[k]; });
  return { isValid: Object.keys(errors).length === 0, errors };
};
