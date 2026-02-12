import { toast } from 'react-toastify';

/**
 * Toast utility functions for displaying notifications
 * All toasts have a minimum duration of 5 seconds as per requirements
 */

const defaultOptions = {
  position: 'top-right',
  autoClose: 5000, // 5 seconds minimum as per requirement 11.1
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
};

/**
 * Display a success toast notification
 * @param {string} message - The success message to display
 * @param {object} options - Optional toast configuration
 */
export const showSuccess = (message, options = {}) => {
  toast.success(message, { ...defaultOptions, ...options });
};

/**
 * Display an error toast notification
 * @param {string} message - The error message to display
 * @param {object} options - Optional toast configuration
 */
export const showError = (message, options = {}) => {
  toast.error(message, { ...defaultOptions, ...options });
};

/**
 * Display a warning toast notification
 * @param {string} message - The warning message to display
 * @param {object} options - Optional toast configuration
 */
export const showWarning = (message, options = {}) => {
  toast.warning(message, { ...defaultOptions, ...options });
};

/**
 * Display an info toast notification
 * @param {string} message - The info message to display
 * @param {object} options - Optional toast configuration
 */
export const showInfo = (message, options = {}) => {
  toast.info(message, { ...defaultOptions, ...options });
};

/**
 * Extract error message from API error response
 * @param {object} error - The error object from axios
 * @returns {string} - The error message to display
 */
export const getErrorMessage = (error) => {
  if (error.response?.data?.error?.message) {
    return error.response.data.error.message;
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
};

/**
 * Display an error toast from an API error
 * @param {object} error - The error object from axios
 * @param {string} fallbackMessage - Optional fallback message if error parsing fails
 */
export const showApiError = (error, fallbackMessage = null) => {
  const message = fallbackMessage || getErrorMessage(error);
  showError(message);
};
