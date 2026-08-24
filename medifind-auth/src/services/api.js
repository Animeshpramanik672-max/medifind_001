import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor — attach token if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medifind_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — normalize errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      if (status === 401) {
        // Token expired — clear auth state
        localStorage.removeItem('medifind_token');
        localStorage.removeItem('medifind_user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
      // Attach a human-readable message
      error.message = data?.message || 'An unexpected error occurred.';
    } else if (error.request) {
      error.message = 'Unable to reach the server. Please check your connection.';
    }
    return Promise.reject(error);
  }
);

export default api;
