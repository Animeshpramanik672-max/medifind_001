import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Heart, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import OTPInput from '../../components/auth/OTPInput';
import Button from '../../components/common/Button';
import { useToast } from '../../context/ToastContext';
import { verifyOTP, verifyAccount, sendForgotPasswordOTP, resendVerifyOTP } from '../../services/authService';
import '../../styles/auth.css';
import '../../styles/forms.css';
import '../../styles/buttons.css';
import '../../components/auth/OTPInput.css';

const OTP_EXPIRY_SECONDS = 60;

const VerifyEmail = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  const email = location.state?.email || '';
  const isForgotPassword = location.state?.isForgotPassword || false;
  const isDoctor = location.state?.isDoctor || false;

  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [loading, setLoading] = useState(false);
  const [timeLeft, setTimeLeft] = useState(OTP_EXPIRY_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [resending, setResending] = useState(false);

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
    setResending(true);
    try {
      let data;
      if (isForgotPassword) {
        data = await sendForgotPasswordOTP({ email });
      } else {
        // Registration flow — public resend endpoint
        data = await resendVerifyOTP({ email });
      }
      if (data.success) {
        toast.success('New verification code sent.', 'Code Sent');
        setTimeLeft(OTP_EXPIRY_SECONDS);
        setCanResend(false);
        setOtp('');
        setOtpError('');
      } else {
        toast.error(data.message || 'Failed to resend code.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong.', 'Error');
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.replace(/\D/g, '').length < 6) {
      setOtpError('Please enter the complete 6-digit code.');
      return;
    }
    setOtpError('');
    setLoading(true);

    try {
      let data;
      if (isForgotPassword) {
        data = await verifyOTP({ email, otp });
      } else {
        // Registration verify — public endpoint, pass email + otp
        data = await verifyAccount({ email, otp });
      }

      if (data.success) {
        toast.success('Verification successful!', 'Verified');
        if (isForgotPassword) {
          navigate('/reset-password', { state: { email, otp } });
        } else {
          navigate('/login', { state: { registered: true } });
        }
      } else {
        setOtpError('Invalid verification code. Please try again.');
        toast.error('Invalid verification code.', 'Error');
      }
    } catch (err) {
      setOtpError('Invalid verification code. Please try again.');
      toast.error(err.message || 'Verification failed.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-centered-layout">
      {/* Logo */}
      <div className="auth-centered-logo">
        <div className="auth-centered-logo-icon">
          <Heart size={18} color="white" />
        </div>
        <span className="auth-centered-logo-text">MediFind</span>
      </div>

      <div className="auth-centered-card">
        <div className="auth-centered-card-icon">
          <Mail size={32} color="var(--color-primary)" />
        </div>

        <h1 className="auth-centered-card-title">Verify OTP</h1>
        <p className="auth-centered-card-description">
          We have sent a 6-digit verification code to your email address
          {email && (
            <> <strong style={{ color: 'var(--color-dark)' }}>{email}</strong></>
          )}.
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
              style={{ justifyContent: 'center', marginBottom: 'var(--spacing-3)' }}
            >
              <AlertCircle size={13} /> {otpError}
            </p>
          )}

          {/* Timer */}
          <div className="otp-timer">
            {canResend ? (
              <>
                Didn't receive code?{' '}
                <button
                  type="button"
                  className="otp-resend-btn"
                  onClick={handleResend}
                  disabled={resending}
                >
                  {resending ? 'Sending...' : 'Resend OTP'}
                </button>
              </>
            ) : (
              <>
                Resend OTP in <span>{formatTime(timeLeft)}</span>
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
          >
            {loading ? 'Verifying...' : 'Verify Code'}
          </Button>
        </form>

        <button
          type="button"
          className="auth-back-link"
          onClick={() => navigate(isForgotPassword ? '/forgot-password' : '/login')}
          style={{ margin: 'var(--spacing-4) auto 0', display: 'flex' }}
        >
          <ArrowLeft size={16} />
          {isForgotPassword ? 'Back to Forgot Password' : 'Back to Login'}
        </button>
      </div>
    </div>
  );
};

export default VerifyEmail;
