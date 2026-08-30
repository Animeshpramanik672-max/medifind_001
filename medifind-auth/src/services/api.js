import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor — attach token and language if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('medifind_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const lang = localStorage.getItem('medifind_lang') || 'en';
    config.headers['Accept-Language'] = lang;

    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — normalize errors and handle session expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data, config } = error.response;

      // Only handle automatic session expiration if this wasn't a direct login/register attempt
      const isAuthAttempt = config?.url?.includes('/login') || config?.url?.includes('/register');

      if (status === 401 && !isAuthAttempt) {
        localStorage.removeItem('medifind_token');
        localStorage.removeItem('medifind_user');

        const currentPath = window.location.pathname;
        if (currentPath.startsWith('/admin') && currentPath !== '/admin/login') {
          window.location.href = '/admin/login';
        } else if (!currentPath.startsWith('/admin') && currentPath !== '/login' && currentPath !== '/register') {
          window.location.href = '/login';
        }
      }

      // Attach a human-readable message from backend response
      error.message = data?.message || 'An unexpected error occurred.';
    } else if (error.request) {
      const isBn = localStorage.getItem('medifind_lang') === 'bn';
      error.message = isBn
        ? 'সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করুন।'
        : 'Unable to reach the server. Please check your connection.';
    }
    return Promise.reject(error);
  }
);

export default api;
