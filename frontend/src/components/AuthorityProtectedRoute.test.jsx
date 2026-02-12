import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AuthorityProtectedRoute from './AuthorityProtectedRoute';

describe('AuthorityProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should redirect to authority login when no token exists', () => {
    render(
      <MemoryRouter initialEntries={['/authority/dashboard']}>
        <Routes>
          <Route path="/authority/login" element={<div>Authority Login Page</div>} />
          <Route
            path="/authority/dashboard"
            element={
              <AuthorityProtectedRoute>
                <div>Authority Dashboard</div>
              </AuthorityProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Authority Login Page')).toBeDefined();
    expect(screen.queryByText('Authority Dashboard')).toBeNull();
  });

  it('should render children when authority token exists', () => {
    localStorage.setItem('authorityToken', 'fake-authority-jwt-token');

    render(
      <MemoryRouter initialEntries={['/authority/dashboard']}>
        <Routes>
          <Route path="/authority/login" element={<div>Authority Login Page</div>} />
          <Route
            path="/authority/dashboard"
            element={
              <AuthorityProtectedRoute>
                <div>Authority Dashboard</div>
              </AuthorityProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Authority Dashboard')).toBeDefined();
    expect(screen.queryByText('Authority Login Page')).toBeNull();
  });
});
