import api from './api';

/**
 * MediFind Auth Service
 * All functions return { success: boolean, data?, message? }
 */

export const registerUser = async (payload) => {
  const response = await api.post('/api/auth/register', payload);
  return response.data;
};

export const registerDoctor = async (payload) => {
  const response = await api.post('/api/auth/doctor/register', payload);
  return response.data;
};

export const login = async (payload) => {
  const response = await api.post('/api/auth/login', payload);
  return response.data;
};

export const googleLogin = async (payload) => {
  const response = await api.post('/api/auth/google', payload);
  return response.data;
};

export const sendVerifyOTP = async () => {
  const response = await api.post('/api/auth/send-verify-otp');
  return response.data;
};

export const resendVerifyOTP = async (payload) => {
  const response = await api.post('/api/auth/resend-verify-otp', payload);
  return response.data;
};

export const verifyAccount = async (payload) => {
  const response = await api.post('/api/auth/verify-account', payload);
  return response.data;
};

export const sendForgotPasswordOTP = async (payload) => {
  const response = await api.post('/api/auth/forgot-password', payload);
  return response.data;
};

export const verifyOTP = async (payload) => {
  const response = await api.post('/api/auth/verify-otp', payload);
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await api.post('/api/auth/reset-password', payload);
  return response.data;
};

export const changePassword = async (payload) => {
  const response = await api.post('/api/auth/change-password', payload);
  return response.data;
};

export const logout = async () => {
  const response = await api.post('/api/auth/logout');
  return response.data;
};

export const getMe = async () => {
  const response = await api.get('/api/auth/me');
  return response.data;
};

export const getAllDoctors = async () => {
  const response = await api.get('/api/auth/doctors');
  return response.data;
};

export const getAllUsers = async () => {
  const response = await api.get('/api/auth/users');
  return response.data;
};

export const updateDoctorProfile = async (payload) => {
  const isFormData = payload instanceof FormData;
  const response = await api.put('/api/auth/doctor/profile', payload, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  });
  return response.data;
};

export const updateUserProfile = async (payload) => {
  const isFormData = payload instanceof FormData;
  const response = await api.put('/api/auth/user/profile', payload, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  });
  return response.data;
};

// ─── Appointment Services ─────────────────────────────────────
export const bookAppointment = async (payload) => {
  const response = await api.post('/api/appointments', payload);
  return response.data;
};

export const getUserAppointments = async () => {
  const response = await api.get('/api/appointments/my');
  return response.data;
};

export const getDoctorAppointments = async () => {
  const response = await api.get('/api/appointments/doctor');
  return response.data;
};

export const getDoctorAnalytics = async () => {
  const response = await api.get('/api/appointments/doctor/analytics');
  return response.data;
};

export const getDoctorActivities = async () => {
  const response = await api.get('/api/appointments/doctor/activities');
  return response.data;
};

export const cancelAppointment = async (id, reason) => {
  const response = await api.patch(`/api/appointments/user/${id}/cancel`, { reason });
  return response.data;
};

export const rescheduleAppointment = async (id, payload) => {
  const response = await api.patch(`/api/appointments/user/${id}/reschedule`, payload);
  return response.data;
};

export const updateAppointmentStatus = async (id, status) => {
  const response = await api.patch(`/api/appointments/${id}/status`, { status });
  return response.data;
};

export const rateDoctor = async (doctorId, rating, review) => {
  const response = await api.post(`/api/auth/doctor/${doctorId}/rate`, { rating, review });
  return response.data;
};

// ─── Schedule Services ────────────────────────────────────────
export const createSchedule = async (payload) => {
  const response = await api.post('/api/schedules', payload);
  return response.data;
};

export const getMySchedules = async () => {
  const response = await api.get('/api/schedules/my');
  return response.data;
};

export const getDoctorSchedule = async (doctorId, date) => {
  const response = await api.get(`/api/schedules/doctor/${doctorId}?date=${date}`);
  return response.data;
};

export const getDoctorAvailableDates = async (doctorId) => {
  const response = await api.get(`/api/schedules/doctor/${doctorId}/dates`);
  return response.data;
};

export const deleteSchedule = async (id) => {
  const response = await api.delete(`/api/schedules/${id}`);
  return response.data;
};

// ─── User Profile Extensions ────────────────────────────────
export const toggleSavedDoctor = async (doctorId) => {
  const response = await api.post('/api/auth/user/save-doctor', { doctorId });
  return response.data;
};

export const markNotificationsRead = async () => {
  const response = await api.put('/api/auth/user/notifications/read');
  return response.data;
};
