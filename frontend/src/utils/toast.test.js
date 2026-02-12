import { describe, it, expect, vi, beforeEach } from 'vitest';
import { toast } from 'react-toastify';
import { showSuccess, showError, showWarning, showInfo, getErrorMessage, showApiError } from './toast';

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

describe('Toast Utility Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('showSuccess', () => {
    it('should call toast.success with message and default options', () => {
      showSuccess('Operation successful');
      
      expect(toast.success).toHaveBeenCalledWith('Operation successful', expect.objectContaining({
        autoClose: 5000,
        position: 'top-right',
      }));
    });

    it('should merge custom options with defaults', () => {
      showSuccess('Success', { autoClose: 10000 });
      
      expect(toast.success).toHaveBeenCalledWith('Success', expect.objectContaining({
        autoClose: 10000,
      }));
    });
  });

  describe('showError', () => {
    it('should call toast.error with message and default options', () => {
      showError('An error occurred');
      
      expect(toast.error).toHaveBeenCalledWith('An error occurred', expect.objectContaining({
        autoClose: 5000,
        position: 'top-right',
      }));
    });
  });

  describe('showWarning', () => {
    it('should call toast.warning with message and default options', () => {
      showWarning('Warning message');
      
      expect(toast.warning).toHaveBeenCalledWith('Warning message', expect.objectContaining({
        autoClose: 5000,
        position: 'top-right',
      }));
    });
  });

  describe('showInfo', () => {
    it('should call toast.info with message and default options', () => {
      showInfo('Info message');
      
      expect(toast.info).toHaveBeenCalledWith('Info message', expect.objectContaining({
        autoClose: 5000,
        position: 'top-right',
      }));
    });
  });

  describe('getErrorMessage', () => {
    it('should extract message from error.response.data.error.message', () => {
      const error = {
        response: {
          data: {
            error: {
              message: 'Validation failed',
            },
          },
        },
      };
      
      expect(getErrorMessage(error)).toBe('Validation failed');
    });

    it('should extract message from error.response.data.message', () => {
      const error = {
        response: {
          data: {
            message: 'Not found',
          },
        },
      };
      
      expect(getErrorMessage(error)).toBe('Not found');
    });

    it('should extract message from error.message', () => {
      const error = {
        message: 'Network error',
      };
      
      expect(getErrorMessage(error)).toBe('Network error');
    });

    it('should return default message for unknown error format', () => {
      const error = {};
      
      expect(getErrorMessage(error)).toBe('An unexpected error occurred. Please try again.');
    });
  });

  describe('showApiError', () => {
    it('should display error toast with extracted message', () => {
      const error = {
        response: {
          data: {
            error: {
              message: 'Invalid credentials',
            },
          },
        },
      };
      
      showApiError(error);
      
      expect(toast.error).toHaveBeenCalledWith('Invalid credentials', expect.any(Object));
    });

    it('should use fallback message when provided', () => {
      const error = {
        message: 'Network error',
      };
      
      showApiError(error, 'Custom error message');
      
      expect(toast.error).toHaveBeenCalledWith('Custom error message', expect.any(Object));
    });
  });

  describe('Toast duration requirement', () => {
    it('should configure toasts with minimum 5 seconds duration', () => {
      showSuccess('Test');
      
      const callArgs = toast.success.mock.calls[0][1];
      expect(callArgs.autoClose).toBeGreaterThanOrEqual(5000);
    });
  });
});
