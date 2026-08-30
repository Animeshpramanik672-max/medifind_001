import api from './api';

/**
 * MediFind Hospital Auth Service
 */

export const registerHospital = async (payload) => {
  const isFormData = payload instanceof FormData;
  const response = await api.post('/api/hospital/auth/register', payload, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  });
  return response.data;
};

export const loginHospital = async (payload) => {
  const response = await api.post('/api/hospital/auth/login', payload);
  return response.data;
};

export const sendVerifyOTP = async () => {
  const response = await api.post('/api/hospital/auth/send-verify-otp');
  return response.data;
};

export const resendVerifyOTP = async (payload) => {
  const response = await api.post('/api/hospital/auth/resend-verify-otp', payload);
  return response.data;
};

export const verifyAccount = async (payload) => {
  const response = await api.post('/api/hospital/auth/verify-account', payload);
  return response.data;
};

export const sendForgotPasswordOTP = async (payload) => {
  const response = await api.post('/api/hospital/auth/forgot-password', payload);
  return response.data;
};

export const verifyResetOTP = async (payload) => {
  const response = await api.post('/api/hospital/auth/verify-reset-otp', payload);
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await api.post('/api/hospital/auth/reset-password', payload);
  return response.data;
};

export const changePassword = async (payload) => {
  const response = await api.post('/api/hospital/auth/change-password', payload);
  return response.data;
};

export const getHospitalProfile = async () => {
  const response = await api.get('/api/hospital/profile');
  return response.data;
};

export const getHospitalAnalytics = async () => {
  const response = await api.get('/api/hospital/analytics');
  return response.data;
};

export const updateHospitalProfile = async (payload) => {
  const isFormData = payload instanceof FormData;
  const response = await api.put('/api/hospital/profile', payload, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  });
  return response.data;
};

export const updateHospitalStaffAndServices = async (payload) => {
  const response = await api.put('/api/hospital/profile/staff-services', payload);
  return response.data;
};

export const logoutHospital = async () => {
  const response = await api.post('/api/hospital/auth/logout');
  return response.data;
};

export const getAllApprovedHospitals = async (params = {}) => {
  const response = await api.get('/api/hospital/all', { params });
  return response.data;
};
