import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Building2, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import OTPInput from '../../components/auth/OTPInput';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import * as hospitalAuthService from '../../services/hospitalAuthService';
import { motion, AnimatePresence } from 'framer-motion';
import AnimatedBackground from '../../components/auth/AnimatedBackground';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';
import '../../components/auth/OTPInput.css';

const OTP_EXPIRY_SECONDS = 60;

const HospitalVerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const email = location.state?.email || '';
  const isForgotPassword = location.state?.isForgotPassword || false;
  const hospitalName = location.state?.hospitalName || '';

  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(OTP_EXPIRY_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);
  const [shake, setShake] = useState(false);
  const [success, setSuccess] = useState(false);

  // Countdown timer
  useEffect(() => {
    if (timeLeft <= 0) {
      setCanResend(true);
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const handleResend = async () => {
    if (!email) {
      toast.error('Email address is missing. Please return to registration.', 'Error');
      return;
    }
    setResending(true);
    try {
      let data;
      if (isForgotPassword) {
        data = await hospitalAuthService.sendForgotPasswordOTP({ email });
      } else {
        data = await hospitalAuthService.resendVerifyOTP({ email });
      }

      if (data.success) {
        toast.success('New 6-digit verification code sent to hospital email.', 'Code Sent');
        setTimeLeft(OTP_EXPIRY_SECONDS);
        setCanResend(false);
        setOtp('');
        setOtpError('');
      } else {
        toast.error(data.message || 'Failed to resend code.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong while resending code.', 'Error');
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.replace(/\D/g, '').length < 6) {
      setOtpError('Please enter the complete 6-digit verification code.');
      return;
    }
    setOtpError('');
    setLoading(true);

    try {
      let data;
      if (isForgotPassword) {
        data = await hospitalAuthService.verifyResetOTP({ email, otp });
      } else {
        data = await hospitalAuthService.verifyAccount({ email, otp });
      }

      if (data.success) {
        setSuccess(true);
        toast.success('Hospital email verified successfully!', 'Verified');

        setTimeout(() => {
          if (isForgotPassword) {
            navigate('/hospital/reset-password', { state: { email, otp } });
          } else {
            navigate('/login', { state: { registered: true } });
          }
        }, 2200);
      } else {
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setTimeout(() => setOtp(''), 1000);
        setOtpError(data.message || 'Invalid verification code. Please try again.');
        toast.error(data.message || 'Invalid verification code.', 'Verification Error');
      }
    } catch (err) {
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setTimeout(() => setOtp(''), 1000);
      setOtpError(err.message || 'Invalid verification code. Please try again.');
      toast.error(err.message || 'Verification failed.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-centered-layout hospital-mode">
      <AnimatedBackground />

      {/* Logo */}
      <motion.div
        className="auth-centered-logo"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div
          className="auth-centered-logo-icon"
          style={{ background: 'linear-gradient(135deg, #4285F4 0%, #4285F4 100%)' }}
        >
          <Building2 size={18} color="white" />
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </motion.div>

      <AnimatePresence mode="wait">
        {!success ? (
          <motion.div
            key="verify-form"
            className="auth-centered-card"
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={shake ? { x: [-5, 5, -5, 5, 0] } : { opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.3 } }}
            transition={shake ? { duration: 0.4 } : { duration: 0.5, ease: 'easeOut', delay: 0.1 }}
          >
            <motion.div
              className="auth-centered-card-icon"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              style={{ background: '#D2E3FC' }}
            >
              <Mail size={32} color="#4285F4" />
            </motion.div>

            <h1 className="auth-centered-card-title">Verify Hospital Email</h1>
            <p className="auth-centered-card-description">
              We have sent a 6-digit verification code to the official hospital email
              {email && (
                <>
                  {' '}
                  <strong style={{ color: 'var(--color-dark, #0F172A)' }}>{email}</strong>
                </>
              )}
              {hospitalName && ` for ${hospitalName}`}.
            </p>

            <form onSubmit={handleVerify} noValidate>
              <OTPInput
                value={otp}
                onChange={(val) => {
                  setOtp(val);
                  if (otpError) setOtpError('');
                }}
                error={!!otpError}
                disabled={loading}
              />

              {otpError && (
                <p
                  className="form-error"
                  role="alert"
                  style={{ justifyContent: 'center', marginBottom: 'var(--spacing-3, 12px)' }}
                >
                  <AlertCircle size={13} /> {otpError}
                </p>
              )}

              {/* Timer */}
              <div className="otp-timer">
                {canResend ? (
                  <>
                    Didn't receive the code?{' '}
                    <button
                      type="button"
                      className="otp-resend-btn"
                      onClick={handleResend}
                      disabled={resending}
                      style={{ color: '#4285F4' }}
                    >
                      {resending ? 'Sending...' : 'Resend OTP'}
                    </button>
                  </>
                ) : (
                  <>
                    Resend code in <span style={{ color: '#4285F4' }}>{formatTime(timeLeft)}</span>
                  </>
                )}
              </div>

              <Button
                type="submit"
                variant="primary"
                fullWidth
                loading={loading}
                disabled={otp.replace(/\D/g, '').length < 6 || loading}
                size="lg"
                style={{
                  background: 'linear-gradient(135deg, #4285F4 0%, #4285F4 100%)',
                  borderColor: '#4285F4',
                }}
              >
                {loading ? 'Verifying Code...' : 'Verify Hospital Account'}
              </Button>
            </form>

            <button
              type="button"
              className="auth-back-link forgot-link"
              onClick={() => navigate(isForgotPassword ? '/hospital/forgot-password' : '/login')}
              style={{ margin: 'var(--spacing-4, 16px) auto 0', display: 'flex' }}
            >
              <ArrowLeft size={16} />
              {isForgotPassword ? 'Back to Forgot Password' : 'Back to Login'}
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="success"
            className="auth-centered-card success-card"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '350px',
            }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 10, delay: 0.1 }}
              style={{
                width: 70,
                height: 70,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #4285F4 0%, #4285F4 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 20,
              }}
            >
              <motion.svg
                width="40"
                height="40"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <motion.polyline
                  points="20 6 9 17 4 12"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                />
              </motion.svg>
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              style={{ color: 'var(--color-heading, #0F172A)', marginBottom: '10px' }}
            >
              Email Verified Successfully!
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              style={{ color: 'var(--color-gray-text, #64748B)', textAlign: 'center', maxWidth: '340px' }}
            >
              {isForgotPassword
                ? 'Proceeding to reset your hospital account password...'
                : 'Your hospital registration is now submitted for administrative credential verification.'}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HospitalVerifyEmail;
