import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProfileUpdatePage from './ProfileUpdatePage';
import api from '../utils/api';

// Mock the api module
vi.mock('../utils/api');

// Mock the MedicalProfileForm component
vi.mock('../components/MedicalProfileForm', () => ({
  default: ({ isUpdate, initialData }) => (
    <div data-testid="medical-profile-form">
      <div>isUpdate: {isUpdate.toString()}</div>
      <div>bloodType: {initialData?.bloodType}</div>
    </div>
  )
}));

// Mock react-toastify
vi.mock('react-toastify', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn()
  }
}));

describe('ProfileUpdatePage', () => {
  const mockProfileData = {
    bloodType: 'A+',
    allergies: ['Peanuts'],
    medications: ['Aspirin'],
    conditions: ['Diabetes'],
    emergencyContacts: [
      {
        name: 'Jane Doe',
        phone: '9876543210',
        relationship: 'Spouse'
      }
    ]
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display loading state initially', () => {
    api.get.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(
      <BrowserRouter>
        <ProfileUpdatePage />
      </BrowserRouter>
    );

    // Check for skeleton loader instead of text
    expect(screen.getByText('Update Medical Profile')).toBeInTheDocument();
    // Skeleton should have animate-pulse class
    const skeleton = document.querySelector('.animate-pulse');
    expect(skeleton).toBeInTheDocument();
  });

  it('should fetch and display profile data', async () => {
    api.get.mockResolvedValue({
      data: {
        success: true,
        profile: mockProfileData
      }
    });

    render(
      <BrowserRouter>
        <ProfileUpdatePage />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('medical-profile-form')).toBeInTheDocument();
    });

    expect(screen.getByText('isUpdate: true')).toBeInTheDocument();
    expect(screen.getByText('bloodType: A+')).toBeInTheDocument();
  });

  it('should call GET /api/profile on mount', async () => {
    api.get.mockResolvedValue({
      data: {
        success: true,
        profile: mockProfileData
      }
    });

    render(
      <BrowserRouter>
        <ProfileUpdatePage />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/api/profile');
    });
  });
});
