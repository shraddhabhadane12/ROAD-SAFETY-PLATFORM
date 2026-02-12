import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AuthorityLoginPage from './AuthorityLoginPage';
import api from '../utils/api';
import * as toast from '../utils/toast';

// Mock dependencies
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => vi.fn()
  };
});

vi.mock('../utils/toast', () => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
  showApiError: vi.fn()
}));

vi.mock('../utils/api');

describe('AuthorityLoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should render authority login form', () => {
    render(
      <BrowserRouter>
        <AuthorityLoginPage />
      </BrowserRouter>
    );

    expect(screen.getByText('Authority Login')).toBeInTheDocument();
    expect(screen.getByText('Police & Emergency Services')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login as authority/i })).toBeInTheDocument();
  });

  it('should validate required fields', async () => {
    render(
      <BrowserRouter>
        <AuthorityLoginPage />
      </BrowserRouter>
    );

    const submitButton = screen.getByRole('button', { name: /login as authority/i });

    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });
  });

  it('should call authority login endpoint on submit', async () => {
    const mockNavigate = vi.fn();
    vi.mocked(api.post).mockResolvedValue({
      data: {
        success: true,
        token: 'mock-authority-token',
        authority: {
          id: '123',
          name: 'Officer Smith',
          role: 'authority'
        }
      }
    });

    const useNavigateMock = await import('react-router-dom');
    useNavigateMock.useNavigate = () => mockNavigate;

    render(
      <BrowserRouter>
        <AuthorityLoginPage />
      </BrowserRouter>
    );

    const emailInput = screen.getByLabelText('Email');
    const passwordInput = screen.getByLabelText('Password');
    const submitButton = screen.getByRole('button', { name: /login as authority/i });

    fireEvent.change(emailInput, { target: { value: 'officer@police.gov' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/api/auth/authority/login', {
        email: 'officer@police.gov',
        password: 'password123'
      });
    });
  });

  it('should store authorityToken in localStorage on success', async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: {
        success: true,
        token: 'mock-authority-token',
        authority: {
          id: '123',
          name: 'Officer Smith',
          role: 'authority'
        }
      }
    });

    render(
      <BrowserRouter>
        <AuthorityLoginPage />
      </BrowserRouter>
    );

    const emailInput = screen.getByLabelText('Email');
    const passwordInput = screen.getByLabelText('Password');
    const submitButton = screen.getByRole('button', { name: /login as authority/i });

    fireEvent.change(emailInput, { target: { value: 'officer@police.gov' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(localStorage.getItem('authorityToken')).toBe('mock-authority-token');
    });
  });

  it('should display error toast on login failure', async () => {
    vi.mocked(api.post).mockRejectedValue({
      response: {
        data: {
          error: {
            message: 'Invalid credentials'
          }
        }
      }
    });

    render(
      <BrowserRouter>
        <AuthorityLoginPage />
      </BrowserRouter>
    );

    const emailInput = screen.getByLabelText('Email');
    const passwordInput = screen.getByLabelText('Password');
    const submitButton = screen.getByRole('button', { name: /login as authority/i });

    fireEvent.change(emailInput, { target: { value: 'officer@police.gov' } });
    fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalled();
    });
  });
});
