import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

describe('Frontend Setup Verification', () => {
  it('should render the app with routing', async () => {
    render(<App />);
    // HomePage should render by default at root path (wait for lazy loading)
    await waitFor(() => {
      expect(screen.getByText('EmergencyQR')).toBeDefined();
    });
  });

  it('should render the tagline on home page', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Save Lives with QR Codes/i)).toBeDefined();
    });
  });
});
