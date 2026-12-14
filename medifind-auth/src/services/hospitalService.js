import api from './api';

const BASE_URL = '/api/hospitals';

/**
 * Get all approved hospitals with search, filters and pagination
 */
export const getPublicHospitals = async (params = {}) => {
  const queryParams = new URLSearchParams();

  if (params.search) queryParams.append('search', params.search);
  if (params.city && params.city !== 'All') queryParams.append('city', params.city);
  if (params.hospitalType && params.hospitalType !== 'All') queryParams.append('hospitalType', params.hospitalType);
  if (params.specialty && params.specialty !== 'All') queryParams.append('specialty', params.specialty);
  if (params.emergencyOnly) queryParams.append('emergencyOnly', 'true');
  if (params.is24Hours) queryParams.append('is24Hours', 'true');
  if (params.minBeds) queryParams.append('minBeds', params.minBeds);
  if (params.sort) queryParams.append('sort', params.sort);
  if (params.page) queryParams.append('page', params.page);
  if (params.limit) queryParams.append('limit', params.limit);

  const res = await api.get(`${BASE_URL}?${queryParams.toString()}`);
  return res.data;
};

/**
 * Get nearby approved hospitals based on latitude & longitude
 */
export const getNearbyHospitals = async (lat, lng, maxDistanceKm = 50, limit = 10) => {
  const res = await api.get(`${BASE_URL}/nearby?lat=${lat}&lng=${lng}&maxDistanceKm=${maxDistanceKm}&limit=${limit}`);
  return res.data;
};

/**
 * Get directory hospitals (verified + basic directory listings) optionally ordered by distance
 */
export const getDirectoryHospitals = async (params = {}) => {
  const res = await api.get(`${BASE_URL}/directory`, { params });
  return res.data;
};

/**
 * Get single approved hospital details
 */
export const getHospitalById = async (id) => {
  const res = await api.get(`${BASE_URL}/${id}`);
  return res.data;
};

/**
 * Add a rating and review for a hospital (supports photo attachments)
 */
export const addHospitalReview = async (id, reviewData) => {
  const isFormData = reviewData instanceof FormData;
  const res = await api.post(`${BASE_URL}/${id}/review`, reviewData, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  });
  return res.data;
};

/**
 * Update hospital profile (Owner or Admin, supports photo attachments)
 */
export const updateHospital = async (id, updateData) => {
  const isFormData = updateData instanceof FormData;
  const res = await api.put(`${BASE_URL}/${id}`, updateData, {
    headers: isFormData ? { 'Content-Type': undefined } : {},
  });
  return res.data;
};
