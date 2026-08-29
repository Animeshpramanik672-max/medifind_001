import api from './api';

/**
 * Request emergency ambulance dispatch to the nearest hospital
 */
export const requestAmbulanceDispatch = async (payload) => {
  const response = await api.post('/api/emergency/dispatch', payload);
  return response.data;
};

/**
 * Get live status and telemetry of an emergency request
 */
export const getEmergencyDetails = async (id) => {
  const response = await api.get(`/api/emergency/${id}`);
  return response.data;
};

/**
 * Cancel an active emergency request
 */
export const cancelEmergencyDispatch = async (id) => {
  const response = await api.post(`/api/emergency/${id}/cancel`);
  return response.data;
};

/**
 * Get active emergency dispatches for a hospital
 */
export const getHospitalActiveEmergencies = async () => {
  const response = await api.get('/api/emergency/hospital/active');
  return response.data;
};

export default {
  requestAmbulanceDispatch,
  getEmergencyDetails,
  cancelEmergencyDispatch,
  getHospitalActiveEmergencies,
};
