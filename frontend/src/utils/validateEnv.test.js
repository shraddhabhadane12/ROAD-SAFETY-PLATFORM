import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { validateEnvironmentVariables } from './validateEnv';

describe('Frontend Environment Variable Validation', () => {
  let originalEnv;
  let consoleErrorSpy;
  let consoleWarnSpy;
  let consoleLogSpy;

  beforeEach(() => {
    // Save original environment
    originalEnv = { ...import.meta.env };
    
    // Spy on console methods
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    // Restore console methods
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleLogSpy.mockRestore();
    
    // Restore environment
    Object.keys(import.meta.env).forEach(key => {
      delete import.meta.env[key];
    });
    Object.assign(import.meta.env, originalEnv);
  });

  test('should throw error with clear message when VITE_API_URL is missing', () => {
    // Remove required environment variable
    delete import.meta.env.VITE_API_URL;

    // Should throw error
    expect(() => validateEnvironmentVariables()).toThrow('Missing required environment variables');

    // Should log error message
    expect(consoleErrorSpy).toHaveBeenCalled();
    const errorCalls = consoleErrorSpy.mock.calls.map(call => call.join(' '));
    const fullErrorMessage = errorCalls.join('\n');

    expect(fullErrorMessage).toContain('Missing required environment variables');
    expect(fullErrorMessage).toContain('VITE_API_URL');
    expect(fullErrorMessage).toContain('Backend API URL');
  });

  test('should provide helpful guidance in error message', () => {
    delete import.meta.env.VITE_API_URL;

    expect(() => validateEnvironmentVariables()).toThrow();

    const errorCalls = consoleErrorSpy.mock.calls.map(call => call.join(' '));
    const fullErrorMessage = errorCalls.join('\n');

    expect(fullErrorMessage).toContain('.env file');
    expect(fullErrorMessage).toContain('.env.example');
    expect(fullErrorMessage).toContain('provide all required values');
  });

  test('should warn when optional VITE_GOOGLE_MAPS_API_KEY is missing', () => {
    // Set required variable but remove optional one
    import.meta.env.VITE_API_URL = 'http://localhost:5000';
    delete import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

    // Should not throw
    expect(() => validateEnvironmentVariables()).not.toThrow();

    // Should log warning
    expect(consoleWarnSpy).toHaveBeenCalled();
    const warnCalls = consoleWarnSpy.mock.calls.map(call => call.join(' '));
    const fullWarnMessage = warnCalls.join('\n');

    expect(fullWarnMessage).toContain('Missing optional environment variables');
    expect(fullWarnMessage).toContain('VITE_GOOGLE_MAPS_API_KEY');
    expect(fullWarnMessage).toContain('Google Maps API Key');
  });

  test('should validate successfully when all required variables are present', () => {
    // Set all required variables
    import.meta.env.VITE_API_URL = 'http://localhost:5000';
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY = 'test-api-key';

    // Should not throw
    expect(() => validateEnvironmentVariables()).not.toThrow();

    // Should log success message
    expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment variables validated successfully');
  });

  test('should validate successfully when only required variables are present', () => {
    // Set only required variables
    import.meta.env.VITE_API_URL = 'http://localhost:5000';
    delete import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

    // Should not throw (optional variables can be missing)
    expect(() => validateEnvironmentVariables()).not.toThrow();

    // Should log success message
    expect(consoleLogSpy).toHaveBeenCalledWith('✅ Environment variables validated successfully');
  });

  test('should handle multiple missing required variables', () => {
    // In current implementation, only VITE_API_URL is required
    // This test ensures the error handling works for the required variable
    delete import.meta.env.VITE_API_URL;

    expect(() => validateEnvironmentVariables()).toThrow();

    const errorCalls = consoleErrorSpy.mock.calls.map(call => call.join(' '));
    const fullErrorMessage = errorCalls.join('\n');

    expect(fullErrorMessage).toContain('VITE_API_URL');
    expect(fullErrorMessage).toContain('Backend API URL');
  });
});
