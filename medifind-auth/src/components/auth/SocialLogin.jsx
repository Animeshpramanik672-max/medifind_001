import React, { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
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
  const [loading, setLoading] = useState(false);

  const handleGoogleSuccess = async (tokenResponse) => {
    setLoading(true);
    try {
      const data = await googleLogin({ 
        credential: tokenResponse.access_token,
        role: isDoctor ? 'doctor' : 'user'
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
    console.warn('[SocialLogin] Google sign-in failed or closed:', err);
    toast.error(
      'Google Sign-In is unavailable or this origin is not authorized. Please log in with your email & password.',
      'Google Login'
    );
  };

  const triggerGoogleLogin = useGoogleLogin({
    onSuccess: handleGoogleSuccess,
    onError: handleGoogleError,
    onNonOAuthError: (nonOAuthErr) => {
      // User closed the popup window without logging in
      console.log('[SocialLogin] Google login popup dismissed by user:', nonOAuthErr);
    },
  });

  return (
    <>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <motion.div 
        style={{ display: 'flex', justifyContent: 'center', width: '100%' }}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        transition={{ type: "spring", stiffness: 400, damping: 10 }}
      >
        <button
          type="button"
          onClick={() => triggerGoogleLogin()}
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
      </motion.div>
    </>
  );
};

export default SocialLogin;
