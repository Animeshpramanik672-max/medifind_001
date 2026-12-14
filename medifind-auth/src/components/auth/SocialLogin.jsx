import React, { useState } from 'react';
import { useGoogleLogin, useGoogleOAuth, GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

/**
 * Google 'G' brand SVG logo
 */
const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" style={{ display: 'block', flexShrink: 0 }}>
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.15z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.41 7.34 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27a7.22 7.22 0 0 1 0-4.54V6.58H1.24a12.01 12.01 0 0 0 0 10.84l4.04-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.59 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);

const SocialLogin = ({ isDoctor = false }) => {
  const { googleLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { scriptLoadedSuccessfully } = useGoogleOAuth();

  const [loading, setLoading] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);

  const handleGoogleSuccess = async (authPayload) => {
    const credential = authPayload?.access_token || authPayload?.credential;
    if (!credential) {
      toast.error('Google did not return a valid credential. Please try again.', 'Google Login');
      return;
    }

    setLoading(true);
    try {
      const data = await googleLogin({
        credential,
        role: isDoctor ? 'doctor' : 'user',
      });
      if (data && data.success) {
        toast.success(`Welcome back, ${data.user?.name || 'User'}!`, 'Login Successful');
        if (data.user?.role === 'doctor') {
          navigate('/doctor/dashboard');
        } else if (data.user?.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/dashboard');
        }
      } else {
        toast.error(data?.message || 'Google login failed.', 'Error');
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong during Google login.', 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = (err) => {
    console.warn('[SocialLogin] Google sign-in failed:', err);
    toast.error(
      'Google Sign-In failed or this domain is not yet added to Authorized JavaScript Origins in Google Cloud Console.',
      'Google Login'
    );
  };

  const triggerGoogleLogin = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: handleGoogleError,
    onNonOAuthError: (nonOAuthErr) => {
      if (nonOAuthErr?.type === 'popup_failed_to_open') {
        console.warn('[SocialLogin] Browser blocked Google login popup:', nonOAuthErr);
        setPopupBlocked(true);
        toast.warning(
          'Your browser blocked the Google popup window. Allow popups or use the native Google button below.',
          'Popup Blocked'
        );
        return;
      }
      console.info('[SocialLogin] Google login popup closed by user.');
    },
  });

  const handleClick = () => {
    if (!scriptLoadedSuccessfully) {
      toast.error(
        'Google Sign-In script is still loading or blocked by an ad-blocker. Please try again or use email & password.',
        'Google Login'
      );
      return;
    }
    triggerGoogleLogin({ prompt: 'select_account' });
  };

  return (
    <>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <motion.div
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', gap: '10px' }}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 400, damping: 10 }}
      >
        <button
          type="button"
          onClick={handleClick}
          disabled={loading}
          style={{
            width: '100%',
            height: '44px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            backgroundColor: '#ffffff',
            border: '1.5px solid #E2E8F0',
            borderRadius: '10px',
            color: '#1E293B',
            fontSize: '14px',
            fontWeight: 600,
            cursor: loading ? 'wait' : 'pointer',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#F8FAFC';
            e.currentTarget.style.borderColor = '#CBD5E1';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#ffffff';
            e.currentTarget.style.borderColor = '#E2E8F0';
          }}
        >
          <GoogleIcon />
          <span>{loading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {popupBlocked && (
          <div
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '10px',
              background: '#fffbeb',
              border: '1px solid #fde68a',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <p style={{ margin: 0, fontSize: '12px', color: '#92400e', textAlign: 'center', lineHeight: 1.4 }}>
              Popups are blocked in this browser window. Allow popups in the address bar or use FedCM Google Sign-In below:
            </p>
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={handleGoogleError}
              use_fedcm_for_button={true}
              theme="outline"
              size="large"
              text="continue_with"
              shape="rectangular"
            />
          </div>
        )}
      </motion.div>
    </>
  );
};

export default SocialLogin;
