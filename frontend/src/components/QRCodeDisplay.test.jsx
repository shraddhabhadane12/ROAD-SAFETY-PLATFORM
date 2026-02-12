import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { toast } from 'react-toastify';
import QRCodeDisplay from './QRCodeDisplay';
import api from '../utils/api';

// Mock dependencies
vi.mock('../utils/api');
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const renderComponent = () => {
  return render(
    <BrowserRouter>
      <QRCodeDisplay />
    </BrowserRouter>
  );
};

describe('QRCodeDisplay Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should display loading spinner while generating QR code', () => {
    api.post.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    renderComponent();
    
    expect(screen.getByText(/generating your qr code/i)).toBeInTheDocument();
  });

  it('should display QR code image after successful generation', async () => {
    const mockResponse = {
      data: {
        success: true,
        qrToken: 'test-token-123',
        qrImageUrl: 'data:image/png;base64,mockImageData',
      },
    };
    
    api.post.mockResolvedValue(mockResponse);
    
    renderComponent();
    
    await waitFor(() => {
      expect(screen.getByAltText(/emergency qr code/i)).toBeInTheDocument();
    });
    
    const img = screen.getByAltText(/emergency qr code/i);
    expect(img).toHaveAttribute('src', 'data:image/png;base64,mockImageData');
  });

  it('should display error message on generation failure', async () => {
    const errorMessage = 'Failed to generate QR code';
    api.post.mockRejectedValue({
      response: {
        data: {
          error: {
            message: errorMessage,
          },
        },
      },
    });
    
    renderComponent();
    
    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
    
    expect(toast.error).toHaveBeenCalledWith(errorMessage, expect.any(Object));
  });

  it('should have download, print, and regenerate buttons', async () => {
    const mockResponse = {
      data: {
        success: true,
        qrToken: 'test-token-123',
        qrImageUrl: 'data:image/png;base64,mockImageData',
      },
    };
    
    api.post.mockResolvedValue(mockResponse);
    
    renderComponent();
    
    await waitFor(() => {
      expect(screen.getByText(/download/i)).toBeInTheDocument();
    });
    
    expect(screen.getByText(/print/i)).toBeInTheDocument();
    expect(screen.getByText(/regenerate/i)).toBeInTheDocument();
  });

  it('should call API again when regenerate button is clicked', async () => {
    const mockResponse = {
      data: {
        success: true,
        qrToken: 'test-token-123',
        qrImageUrl: 'data:image/png;base64,mockImageData',
      },
    };
    
    api.post.mockResolvedValue(mockResponse);
    
    renderComponent();
    
    await waitFor(() => {
      expect(screen.getByText(/regenerate/i)).toBeInTheDocument();
    });
    
    const regenerateButton = screen.getByText(/regenerate/i);
    await userEvent.click(regenerateButton);
    
    // API should be called twice: once on mount, once on regenerate
    await waitFor(() => {
      expect(api.post).toHaveBeenCalledTimes(2);
    });
  });

  it('should display QR code at 400x400px', async () => {
    const mockResponse = {
      data: {
        success: true,
        qrToken: 'test-token-123',
        qrImageUrl: 'data:image/png;base64,mockImageData',
      },
    };
    
    api.post.mockResolvedValue(mockResponse);
    
    renderComponent();
    
    await waitFor(() => {
      expect(screen.getByAltText(/emergency qr code/i)).toBeInTheDocument();
    });
    
    const img = screen.getByAltText(/emergency qr code/i);
    expect(img).toHaveClass('w-[400px]');
    expect(img).toHaveClass('h-[400px]');
  });

  it('should show try again button on error', async () => {
    api.post.mockRejectedValue({
      response: {
        data: {
          error: {
            message: 'Network error',
          },
        },
      },
    });
    
    renderComponent();
    
    await waitFor(() => {
      expect(screen.getByText(/try again/i)).toBeInTheDocument();
    });
  });
});
