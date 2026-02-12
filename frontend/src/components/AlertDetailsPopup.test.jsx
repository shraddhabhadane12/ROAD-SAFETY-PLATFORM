import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AlertDetailsPopup from './AlertDetailsPopup';
import api from '../utils/api';
import { toast } from 'react-toastify';

vi.mock('../utils/api');
vi.mock('react-toastify');

describe('AlertDetailsPopup', () => {
  const mockAlert = {
    id: 'alert123',
    alertNumber: 'A001',
    status: 'active',
    timestamp: '2024-02-09T10:30:00Z',
    location: {
      lat: 28.6139,
      lng: 77.2090,
    },
    victim: {
      name: 'John Doe',
      bloodType: 'O+',
      allergies: ['Penicillin', 'Peanuts'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
    },
    emergencyContacts: [
      {
        name: 'Jane Doe',
        phone: '9876543210',
        relationship: 'Spouse',
      },
      {
        name: 'Bob Smith',
        phone: '9876543211',
        relationship: 'Friend',
      },
    ],
  };

  const mockOnClose = vi.fn();
  const mockOnAlertUpdated = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders alert details correctly', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.getByText('Alert A001')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('O+')).toBeInTheDocument();
    expect(screen.getByText('Penicillin, Peanuts')).toBeInTheDocument();
    expect(screen.getByText('Aspirin')).toBeInTheDocument();
    expect(screen.getByText('Diabetes')).toBeInTheDocument();
  });

  it('renders emergency contacts', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('Spouse')).toBeInTheDocument();
    expect(screen.getByText(/9876543210/)).toBeInTheDocument();
    expect(screen.getByText('Bob Smith')).toBeInTheDocument();
    expect(screen.getByText('Friend')).toBeInTheDocument();
    expect(screen.getByText(/9876543211/)).toBeInTheDocument();
  });

  it('displays location coordinates with Google Maps link', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    const locationLink = screen.getByText(/28.613900, 77.209000/);
    expect(locationLink).toBeInTheDocument();
    expect(locationLink).toHaveAttribute(
      'href',
      'https://www.google.com/maps?q=28.6139,77.209'
    );
  });

  it('shows dispatch button for active alerts', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.getByText(/Dispatch Ambulance/)).toBeInTheDocument();
    expect(screen.getByText(/Mark Resolved/)).toBeInTheDocument();
  });

  it('does not show dispatch button for dispatched alerts', () => {
    const dispatchedAlert = { ...mockAlert, status: 'dispatched' };
    render(
      <AlertDetailsPopup
        alert={dispatchedAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.queryByText(/Dispatch Ambulance/)).not.toBeInTheDocument();
    expect(screen.getByText(/Mark Resolved/)).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    const closeButtons = screen.getAllByText('Close');
    fireEvent.click(closeButtons[0]);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('dispatches ambulance successfully', async () => {
    const updatedAlert = { ...mockAlert, status: 'dispatched' };
    api.patch.mockResolvedValue({
      data: {
        success: true,
        alert: updatedAlert,
      },
    });

    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    const dispatchButton = screen.getByText(/Dispatch Ambulance/);
    fireEvent.click(dispatchButton);

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/api/dashboard/alerts/alert123/dispatch');
      expect(toast.success).toHaveBeenCalledWith('Ambulance dispatched successfully', expect.any(Object));
      expect(mockOnAlertUpdated).toHaveBeenCalledWith(updatedAlert);
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('resolves alert successfully', async () => {
    const resolvedAlert = { ...mockAlert, status: 'resolved' };
    api.patch.mockResolvedValue({
      data: {
        success: true,
        alert: resolvedAlert,
      },
    });

    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    const resolveButton = screen.getByText(/Mark Resolved/);
    fireEvent.click(resolveButton);

    await waitFor(() => {
      expect(api.patch).toHaveBeenCalledWith('/api/dashboard/alerts/alert123/resolve');
      expect(toast.success).toHaveBeenCalledWith('Alert marked as resolved', expect.any(Object));
      expect(mockOnAlertUpdated).toHaveBeenCalledWith(resolvedAlert);
      expect(mockOnClose).toHaveBeenCalled();
    });
  });

  it('handles dispatch error', async () => {
    api.patch.mockRejectedValue({
      response: {
        data: {
          error: {
            message: 'Failed to dispatch',
          },
        },
      },
    });

    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    const dispatchButton = screen.getByText(/Dispatch Ambulance/);
    fireEvent.click(dispatchButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to dispatch', expect.any(Object));
      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  it('returns null when alert is null', () => {
    const { container } = render(
      <AlertDetailsPopup
        alert={null}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('displays correct status badge colors', () => {
    const { rerender } = render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    let statusBadge = screen.getByText('ACTIVE');
    expect(statusBadge).toHaveClass('bg-red-100', 'text-red-800');

    rerender(
      <AlertDetailsPopup
        alert={{ ...mockAlert, status: 'dispatched' }}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    statusBadge = screen.getByText('DISPATCHED');
    expect(statusBadge).toHaveClass('bg-yellow-100', 'text-yellow-800');

    rerender(
      <AlertDetailsPopup
        alert={{ ...mockAlert, status: 'resolved' }}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    statusBadge = screen.getByText('RESOLVED');
    expect(statusBadge).toHaveClass('bg-green-100', 'text-green-800');
  });

  it('renders scene photo when incident report has photo', () => {
    const alertWithPhoto = {
      ...mockAlert,
      incidentReport: {
        photo: {
          imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          captureTimestamp: '2024-02-09T10:30:00Z',
          format: 'image/jpeg',
          size: 50000,
        },
        location: {
          coordinates: [77.2090, 28.6139], // [longitude, latitude]
          accuracy: 10.5,
        },
      },
    };

    render(
      <AlertDetailsPopup
        alert={alertWithPhoto}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.getByText('Scene Photo')).toBeInTheDocument();
    const scenePhoto = screen.getByAltText('Emergency scene');
    expect(scenePhoto).toBeInTheDocument();
    expect(scenePhoto).toHaveAttribute('src', 'data:image/jpeg;base64,/9j/4AAQSkZJRg==');
    expect(screen.getByText(/48.8 KB/)).toBeInTheDocument();
  });

  it('does not render scene photo section when incident report has no photo', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.queryByText('Scene Photo')).not.toBeInTheDocument();
    expect(screen.queryByAltText('Emergency scene')).not.toBeInTheDocument();
  });

  it('displays photo metadata correctly', () => {
    const alertWithPhoto = {
      ...mockAlert,
      incidentReport: {
        photo: {
          imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          captureTimestamp: '2024-02-09T10:30:00Z',
          format: 'image/jpeg',
          size: 50000,
        },
        location: {
          coordinates: [77.2090, 28.6139], // [longitude, latitude]
          accuracy: 10.5,
        },
      },
    };

    render(
      <AlertDetailsPopup
        alert={alertWithPhoto}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.getByText('Captured:')).toBeInTheDocument();
    expect(screen.getByText('GPS Coordinates:')).toBeInTheDocument();
    const gpsLinks = screen.getAllByText(/28.613900, 77.209000/);
    expect(gpsLinks.length).toBeGreaterThan(0);
    expect(screen.getByText('GPS Accuracy:')).toBeInTheDocument();
    expect(screen.getByText('±10.5m')).toBeInTheDocument();
    expect(screen.getByText('Photo Size:')).toBeInTheDocument();
    expect(screen.getByText(/48.8 KB/)).toBeInTheDocument();
  });

  it('renders download button when photo is available', () => {
    const alertWithPhoto = {
      ...mockAlert,
      incidentReport: {
        photo: {
          imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          captureTimestamp: '2024-02-09T10:30:00Z',
          format: 'image/jpeg',
          size: 50000,
        },
        location: {
          coordinates: [77.2090, 28.6139],
          accuracy: 10.5,
        },
      },
    };

    render(
      <AlertDetailsPopup
        alert={alertWithPhoto}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.getByText('Download Photo & Report')).toBeInTheDocument();
  });

  it('does not render download button when photo is not available', () => {
    render(
      <AlertDetailsPopup
        alert={mockAlert}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    expect(screen.queryByText('Download Photo & Report')).not.toBeInTheDocument();
  });

  it('displays GPS coordinates link in photo metadata', () => {
    const alertWithPhoto = {
      ...mockAlert,
      incidentReport: {
        photo: {
          imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
          captureTimestamp: '2024-02-09T10:30:00Z',
          format: 'image/jpeg',
          size: 50000,
        },
        location: {
          coordinates: [77.2090, 28.6139],
          accuracy: 10.5,
        },
      },
    };

    render(
      <AlertDetailsPopup
        alert={alertWithPhoto}
        onClose={mockOnClose}
        onAlertUpdated={mockOnAlertUpdated}
      />
    );

    const gpsLinks = screen.getAllByText(/28.613900, 77.209000/);
    expect(gpsLinks.length).toBeGreaterThan(0);
    gpsLinks.forEach(link => {
      expect(link).toHaveAttribute('href', expect.stringContaining('google.com/maps'));
    });
  });
});
