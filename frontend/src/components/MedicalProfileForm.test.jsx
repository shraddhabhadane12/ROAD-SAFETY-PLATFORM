import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { toast } from 'react-toastify';
import MedicalProfileForm from './MedicalProfileForm';
import api from '../utils/api';

// Mock dependencies
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn()
  };
});

vi.mock('react-toastify', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn()
  }
}));

vi.mock('../utils/api');

describe('MedicalProfileForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all form fields', () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    // Check for blood type dropdown
    expect(screen.getByLabelText(/blood type/i)).toBeInTheDocument();
    
    // Check for section labels
    expect(screen.getByText(/allergies/i)).toBeInTheDocument();
    expect(screen.getByText(/current medications/i)).toBeInTheDocument();
    expect(screen.getByText(/medical conditions/i)).toBeInTheDocument();
    expect(screen.getByText(/emergency contacts/i)).toBeInTheDocument();
    
    // Check for submit button
    expect(screen.getByRole('button', { name: /create profile/i })).toBeInTheDocument();
  });

  it('displays all 8 blood type options', () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    const bloodTypeSelect = screen.getByLabelText(/blood type/i);
    const options = bloodTypeSelect.querySelectorAll('option');
    
    // Should have 9 options (1 placeholder + 8 blood types)
    expect(options).toHaveLength(9);
    
    const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
    bloodTypes.forEach(type => {
      expect(screen.getByRole('option', { name: type })).toBeInTheDocument();
    });
  });

  it('allows adding and removing allergies', () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    // Initially no allergy inputs
    expect(screen.queryByPlaceholderText(/penicillin/i)).not.toBeInTheDocument();
    
    // Add an allergy
    const addAllergyButton = screen.getByRole('button', { name: /add allergy/i });
    fireEvent.click(addAllergyButton);
    
    // Now should have one allergy input
    const allergyInput = screen.getByPlaceholderText(/penicillin/i);
    expect(allergyInput).toBeInTheDocument();
    
    // Type in the allergy input
    fireEvent.change(allergyInput, { target: { value: 'Penicillin' } });
    expect(allergyInput.value).toBe('Penicillin');
    
    // Remove the allergy - get all remove buttons and click the first one (for allergies)
    const removeButtons = screen.getAllByRole('button', { name: /^remove$/i });
    fireEvent.click(removeButtons[0]);
    
    // Should be gone
    expect(screen.queryByPlaceholderText(/penicillin/i)).not.toBeInTheDocument();
  });

  it('initializes with 2 emergency contacts', () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    expect(screen.getByText('Contact 1')).toBeInTheDocument();
    expect(screen.getByText('Contact 2')).toBeInTheDocument();
  });

  it('validates required blood type', async () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    const submitButton = screen.getByRole('button', { name: /create profile/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/blood type is required/i)).toBeInTheDocument();
    });
  });

  it('validates phone number format for emergency contacts', async () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    // Fill in blood type
    const bloodTypeSelect = screen.getByLabelText(/blood type/i);
    fireEvent.change(bloodTypeSelect, { target: { value: 'A+' } });

    // Fill in first contact with invalid phone
    const phoneInputs = screen.getAllByPlaceholderText(/10-digit phone number/i);
    const nameInputs = screen.getAllByPlaceholderText(/contact name/i);
    const relationshipInputs = screen.getAllByPlaceholderText(/relationship/i);

    fireEvent.change(nameInputs[0], { target: { value: 'John Doe' } });
    fireEvent.change(phoneInputs[0], { target: { value: '123' } }); // Invalid phone
    fireEvent.change(relationshipInputs[0], { target: { value: 'Brother' } });

    const submitButton = screen.getByRole('button', { name: /create profile/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/phone must be exactly 10 digits/i)).toBeInTheDocument();
    });
  });

  it('requires at least one complete emergency contact', async () => {
    render(
      <BrowserRouter>
        <MedicalProfileForm />
      </BrowserRouter>
    );

    // Fill in blood type only
    const bloodTypeSelect = screen.getByLabelText(/blood type/i);
    fireEvent.change(bloodTypeSelect, { target: { value: 'O+' } });

    const submitButton = screen.getByRole('button', { name: /create profile/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(/at least one complete emergency contact is required/i)).toBeInTheDocument();
    });
  });
});
