import axios from 'axios';
import { showApiError } from './toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Determines if a URL belongs to an authority-protected endpoint
 * @param {string} url - The request URL
 * @returns {boolean} True if the endpoint requires authority token
 */
const isAuthorityEndpoint = (url) => {
  if (!url) return false;
  
  const authorityPatterns = [
    '/authority',
    '/dashboard',
    '/report/', // PDF download endpoints
  ];
  
  return authorityPatterns.some(pattern => url.includes(pattern));
};

// Add JWT token to requests if available
api.interceptors.request.use(
  (config) => {
    // Use appropriate token based on endpoint type
    const requiresAuthorityToken = isAuthorityEndpoint(config.url);
    const token = requiresAuthorityToken
      ? localStorage.getItem('authorityToken')
      : localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Determines if a URL is an authentication endpoint
 * @param {string} url - The request URL
 * @returns {boolean} True if the endpoint is for authentication
 */
const isAuthEndpoint = (url) => {
  if (!url) return false;
  
  const authPatterns = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/authority/login',
  ];
  
  return authPatterns.some(pattern => url.includes(pattern));
};

// Handle 401 errors by redirecting to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const suppressToast = error.config?.suppressErrorToast;
    const requestUrl = error.config?.url || '';

    // Don't redirect on 401 for auth endpoints (login/register)
    // Those return 401 for invalid credentials, not expired sessions
    if (error.response?.status === 401 && !isAuthEndpoint(requestUrl)) {
      const requiresAuthorityToken = isAuthorityEndpoint(requestUrl);

      if (requiresAuthorityToken) {
        localStorage.removeItem('authorityToken');
        if (!suppressToast) {
          showApiError(error, 'Your session has expired. Please log in again.');
        }
        window.location.href = '/authority/login';
      } else {
        localStorage.removeItem('token');
        if (!suppressToast) {
          showApiError(error, 'Your session has expired. Please log in again.');
        }
        window.location.href = '/login';
      }
    } else if (!suppressToast) {
      // Display error toast for all API errors (including login 401 "invalid credentials")
      showApiError(error);
    }
    return Promise.reject(error);
  }
);

export default api;
