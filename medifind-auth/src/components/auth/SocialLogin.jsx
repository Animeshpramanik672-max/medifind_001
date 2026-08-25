import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useNavigate } from 'react-router-dom';

/**
 * SocialLogin - Google login button with divider
 */
import { motion } from 'framer-motion';

const SocialLogin = ({ isDoctor = false }) => {
  const { googleLogin } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSuccess = async (credentialResponse) => {
    try {
      const data = await googleLogin({ 
        credential: credentialResponse.credential,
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
    }
  };

  const handleError = () => {
    toast.error('Google login was unsuccessful.', 'Error');
  };

  return (
    <>
      <div className="auth-divider">
        <span>or</span>
      </div>
      <motion.div 
        style={{ display: 'flex', justifyContent: 'center' }}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        transition={{ type: "spring", stiffness: 400, damping: 10 }}
      >
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={handleError}
          useOneTap
        />
      </motion.div>
    </>
  );
};

export default SocialLogin;
