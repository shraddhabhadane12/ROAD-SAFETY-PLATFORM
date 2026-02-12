import axios from 'axios';
import { showApiError } from './toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to requests if available
api.interceptors.request.use(
  (config) => {
    // Check if this is an authority endpoint
    const isAuthorityEndpoint = config.url?.includes('/authority') || config.url?.includes('/dashboard');
    
    // Use appropriate token based on endpoint
    const token = isAuthorityEndpoint 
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

// Handle 401 errors by redirecting to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Check if the request config has suppressErrorToast flag
    const suppressToast = error.config?.suppressErrorToast;
    
    if (error.response && error.response.status === 401) {
      // Check if this was an authority endpoint
      const isAuthorityEndpoint = error.config?.url?.includes('/authority') || error.config?.url?.includes('/dashboard');
      
      if (isAuthorityEndpoint) {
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
      // Display error toast for all other API errors (unless suppressed)
      showApiError(error);
    }
    return Promise.reject(error);
  }
);

export default api;
