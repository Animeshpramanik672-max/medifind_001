import api from './api';

/**
 * Admin Authentication Services
 */
export const adminLogin = async (payload) => {
  const response = await api.post('/api/admin/auth/login', payload);
  return response.data;
};

export const adminLogout = async () => {
  const response = await api.post('/api/admin/auth/logout');
  return response.data;
};

export const getAdminMe = async () => {
  const response = await api.get('/api/admin/auth/me');
  return response.data;
};

/**
 * Admin Management & Overview Services
 */
export const getAdminStats = async () => {
  const response = await api.get('/api/admin/stats');
  return response.data;
};

export const getAdminUsers = async (params = {}) => {
  const response = await api.get('/api/admin/users', { params });
  return response.data;
};

export const getAdminDoctors = async (params = {}) => {
  const response = await api.get('/api/admin/doctors', { params });
  return response.data;
};

export const getAdminAppointments = async (params = {}) => {
  const response = await api.get('/api/admin/appointments', { params });
  return response.data;
};

export const getAdminHospitals = async (params = {}) => {
  const response = await api.get('/api/admin/hospitals', { params });
  return response.data;
};

export const approveDoctor = async (doctorId) => {
  const response = await api.patch(`/api/admin/doctors/${doctorId}/approve`);
  return response.data;
};

export const rejectDoctor = async (doctorId, reason = '') => {
  const response = await api.patch(`/api/admin/doctors/${doctorId}/reject`, { reason });
  return response.data;
};

export const approveHospital = async (hospitalId) => {
  const response = await api.patch(`/api/admin/hospitals/${hospitalId}/approve`);
  return response.data;
};

export const rejectHospital = async (hospitalId, reason) => {
  const response = await api.patch(`/api/admin/hospitals/${hospitalId}/reject`, { reason });
  return response.data;
};

export const updateUserStatus = async (userId, isActive) => {
  const response = await api.patch(`/api/admin/users/${userId}/status`, { isActive });
  return response.data;
};

export const updateDoctorStatus = async (doctorId, isActive) => {
  const response = await api.patch(`/api/admin/doctors/${doctorId}/status`, { isActive });
  return response.data;
};

export const updateHospitalStatus = async (hospitalId, isActive) => {
  const response = await api.patch(`/api/admin/hospitals/${hospitalId}/status`, { isActive });
  return response.data;
};

export const getAdminAnalytics = async (params = {}) => {
  const response = await api.get('/api/admin/analytics', { params });
  return response.data;
};

export const getAdminActivities = async (params = {}) => {
  const response = await api.get('/api/admin/activities', { params });
  return response.data;
};

export const getSystemHealth = async () => {
  const response = await api.get('/api/admin/health');
  return response.data;
};

/**
 * Administrator Accounts Management
 */
export const getAdminAccounts = async () => {
  const response = await api.get('/api/admin/admins');
  return response.data;
};

export const createNewAdmin = async (payload) => {
  const response = await api.post('/api/admin/admins', payload);
  return response.data;
};

export const updateAdminAccountStatus = async (adminId, isActive) => {
  const response = await api.patch(`/api/admin/admins/${adminId}/status`, { isActive });
  return response.data;
};

