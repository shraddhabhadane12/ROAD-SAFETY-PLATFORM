import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import DashboardMap from './DashboardMap';
import api from '../utils/api';

// Mock the API
vi.mock('../utils/api');

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

describe('DashboardMap', () => {
  beforeEach(() => {
    // Mock environment variable
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY = 'test-api-key';
  });

  afterEach(() => {
    vi.clearAllMocks();
    delete global.google;
  });

  it('should render loading state when Google Maps is not loaded', () => {
    // Ensure Google Maps is not available
    delete global.google;
    
    render(<DashboardMap />);
    expect(screen.getByText(/loading map/i)).toBeInTheDocument();
  });

  it('should fetch alerts on mount when map is loaded', async () => {
    // Mock Google Maps API
    global.google = {
      maps: {
        Map: vi.fn(() => ({
          setCenter: vi.fn(),
          setZoom: vi.fn(),
        })),
        Marker: vi.fn(() => ({
          setMap: vi.fn(),
          addListener: vi.fn(),
        })),
      },
    };

    const mockAlerts = [
      {
        id: '1',
        alertNumber: 'A001',
        location: { lat: 28.6139, lng: 77.2090 },
        status: 'active',
        timestamp: new Date().toISOString(),
        victim: {
          name: 'Test User',
          bloodType: 'O+',
          allergies: [],
          medications: [],
          conditions: [],
        },
        emergencyContacts: [],
      },
    ];

    api.get.mockResolvedValue({
      data: {
        success: true,
        alerts: mockAlerts,
      },
    });

    render(<DashboardMap />);

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/api/dashboard/alerts');
    });
  });

  it('should display error message when Google Maps API key is missing', () => {
    delete import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    delete global.google;
    
    render(<DashboardMap />);
    
    // Component should show fallback view when API key is missing
    expect(screen.getByText(/Map View Unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Google Maps API key not configured/i)).toBeInTheDocument();
  });

  it('should handle API errors gracefully', async () => {
    global.google = {
      maps: {
        Map: vi.fn(() => ({
          setCenter: vi.fn(),
          setZoom: vi.fn(),
        })),
        Marker: vi.fn(() => ({
          setMap: vi.fn(),
          addListener: vi.fn(),
        })),
      },
    };

    api.get.mockRejectedValue(new Error('Network error'));

    render(<DashboardMap />);

    // Should not crash on API error
    await waitFor(() => {
      expect(api.get).toHaveBeenCalled();
    });
  });

  it('should render photo thumbnail in alert card when incident report has photo', async () => {
    // Use fallback mode (no Google Maps) to test list view
    delete import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    delete global.google;

    const mockAlerts = [
      {
        _id: '1',
        alertNumber: 'A001',
        location: { lat: 28.6139, lng: 77.2090 },
        status: 'active',
        timestamp: new Date().toISOString(),
        victim: {
          name: 'Test User',
          bloodType: 'O+',
        },
        incidentReport: {
          photo: {
            imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
            captureTimestamp: new Date().toISOString(),
            format: 'image/jpeg',
            size: 50000,
          },
        },
      },
    ];

    api.get.mockResolvedValue({
      data: {
        success: true,
        alerts: mockAlerts,
      },
    });

    render(<DashboardMap />);

    await waitFor(() => {
      const photoThumbnail = screen.getByAltText('Scene photo');
      expect(photoThumbnail).toBeInTheDocument();
      expect(photoThumbnail).toHaveAttribute('src', 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');
      expect(photoThumbnail).toHaveClass('w-16', 'h-16', 'object-cover', 'rounded');
    });
  });

  it('should not render photo thumbnail when incident report has no photo', async () => {
    // Use fallback mode (no Google Maps) to test list view
    delete import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    delete global.google;

    const mockAlerts = [
      {
        _id: '1',
        alertNumber: 'A001',
        location: { lat: 28.6139, lng: 77.2090 },
        status: 'active',
        timestamp: new Date().toISOString(),
        victim: {
          name: 'Test User',
          bloodType: 'O+',
        },
      },
    ];

    api.get.mockResolvedValue({
      data: {
        success: true,
        alerts: mockAlerts,
      },
    });

    render(<DashboardMap />);

    await waitFor(() => {
      expect(screen.queryByAltText('Scene photo')).not.toBeInTheDocument();
    });
  });

  it('should call onMarkerClick when alert card with photo is clicked', async () => {
    // Use fallback mode (no Google Maps) to test list view
    delete import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    delete global.google;

    const mockOnMarkerClick = vi.fn();
    const mockAlerts = [
      {
        _id: '1',
        alertNumber: 'A001',
        location: { lat: 28.6139, lng: 77.2090 },
        status: 'active',
        timestamp: new Date().toISOString(),
        victim: {
          name: 'Test User',
          bloodType: 'O+',
        },
        incidentReport: {
          photo: {
            imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
            captureTimestamp: new Date().toISOString(),
            format: 'image/jpeg',
            size: 50000,
          },
        },
      },
    ];

    api.get.mockResolvedValue({
      data: {
        success: true,
        alerts: mockAlerts,
      },
    });

    render(<DashboardMap onMarkerClick={mockOnMarkerClick} />);

    await waitFor(() => {
      expect(screen.getByText('A001')).toBeInTheDocument();
    });

    const alertCard = screen.getByText('A001').closest('div[class*="border"]');
    fireEvent.click(alertCard);

    expect(mockOnMarkerClick).toHaveBeenCalledWith(mockAlerts[0]);
  });
});
