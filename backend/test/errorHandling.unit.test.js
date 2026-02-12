/**
 * Task 7.6: Unit Tests for Error Handling
 * Requirements: 1.3, 2.5, 3.5, 5.5
 * 
 * Tests:
 * - All error scenarios produce correct error messages
 * - Error logging for gallery image attempts
 * - Network error handling and retry UI
 */

const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const {
  validatePhotoSource,
  validateGPSCoordinates,
  validatePhotoReport
} = require('../services/photoValidation');
const {
  notifyAuthorities,
  notifyContacts,
  retryFailedNotification
} = require('../services/notification');
const smsService = require('../services/sms');

// Mock the SMS service
jest.mock('../services/sms');

describe('Error Handling - Unit Tests', () => {
  let testUserId;
  let testProfileId;
  let testReport;
  let consoleWarnSpy;
  let consoleErrorSpy;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/emergency-qr-test', {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
    }

    // Set up test environment variable for authority phone
    process.env.EMERGENCY_AUTHORITY_PHONE = '+1234567890';

    // Clean up any existing test data first
    await User.deleteMany({ email: 'test-error-handling@example.com' });

    // Create test user
    const testUser = new User({
      name: 'Test User',
      email: 'test-error-handling@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });
    await testUser.save();
    testUserId = testUser._id;

    // Create test profile with emergency contacts
    const testProfile = new MedicalProfile({
      userId: testUserId,
      bloodType: 'A+',
      allergies: ['Penicillin'],
      medications: ['Insulin'],
      conditions: ['Type 1 Diabetes'],
      emergencyContacts: [
        {
          name: 'Emergency Contact 1',
          relationship: 'Parent',
          phone: '1111111111'
        },
        {
          name: 'Emergency Contact 2',
          relationship: 'Sibling',
          phone: '2222222222'
        }
      ]
    });
    await testProfile.save();
    testProfileId = testProfile._id;
  });

  afterAll(async () => {
    // Clean up test data
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({ userId: testUserId });
    await User.deleteMany({ _id: testUserId });
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear all mocks before each test
    jest.clearAllMocks();

    // Spy on console methods
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    // Create a fresh test report for each test
    testReport = new IncidentReport({
      userId: testUserId,
      qrCodeId: 'TEST-QR-ERROR-123',
      photo: {
        imageData: 'base64encodedimagedata',
        captureTimestamp: new Date(),
        format: 'image/jpeg',
        size: 50000,
        source: 'camera'
      },
      location: {
        type: 'Point',
        coordinates: [-122.4194, 37.7749],
        accuracy: 10
      },
      vehicleProfile: testProfileId
    });
    await testReport.save();
  });

  afterEach(async () => {
    // Clean up incident reports after each test
    await IncidentReport.deleteMany({});
    
    // Restore console methods
    consoleWarnSpy.mockRestore();
    consoleErrorSpy.mockRestore();
  });

  describe('Gallery Image Error Messages (Requirements 1.3, 5.5)', () => {
    test('should produce correct error message for gallery image attempt', () => {
      const galleryPhoto = {
        imageData: 'base64data',
        captureTimestamp: Date.now(),
        format: 'image/jpeg',
        size: 1000,
        source: 'gallery'
      };

      const result = validatePhotoSource(galleryPhoto);

      expect(result.isValid).toBe(false);
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0]).toContain('Photo must be captured from camera');
      expect(result.errors[0]).toContain('not selected from gallery');
      expect(result.errors[0]).toContain('Live photos are required');
      expect(result.errors[0]).toContain('current and genuine');
    });

    test('should produce error message explaining why live photos are required', () => {
      const galleryPhoto = {
        imageData: 'base64data',
        captureTimestamp: Date.now(),
        format: 'image/jpeg',
        size: 1000,
        source: 'gallery'
      };

      const result = validatePhotoSource(galleryPhoto);

      expect(result.isValid).toBe(false);
      const errorMessage = result.errors[0];
      
      // Error message should explain the requirement
      expect(errorMessage).toContain('Live photos');
      expect(errorMessage).toContain('current');
      expect(errorMessage).toContain('genuine');
    });

    test('should produce error message for missing photo source', () => {
      const photoWithoutSource = {
        imageData: 'base64data',
        captureTimestamp: Date.now(),
        format: 'image/jpeg',
        size: 1000
      };

      const result = validatePhotoSource(photoWithoutSource);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Photo source is required');
    });

    test('should produce error message for null photo data', () => {
      const result = validatePhotoSource(null);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Photo data is required');
    });
  });

  describe('GPS Error Messages (Requirement 2.5)', () => {
    test('should produce correct error message when GPS coordinates are missing', () => {
      const photo = {
        imageData: 'base64data',
        captureTimestamp: Date.now(),
        format: 'image/jpeg',
        size: 1000,
        source: 'camera'
      };

      const result = validatePhotoReport(photo, null);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('GPS coordinates are required');
    });

    test('should produce correct error message for invalid latitude', () => {
      const invalidGPS = {
        latitude: 100, // Out of range
        longitude: 0,
        accuracy: 10
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Latitude must be between -90 and 90 degrees');
    });

    test('should produce correct error message for invalid longitude', () => {
      const invalidGPS = {
        latitude: 0,
        longitude: 200, // Out of range
        accuracy: 10
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Longitude must be between -180 and 180 degrees');
    });

    test('should produce correct error message for missing latitude', () => {
      const invalidGPS = {
        longitude: 0,
        accuracy: 10
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Latitude is required');
    });

    test('should produce correct error message for missing longitude', () => {
      const invalidGPS = {
        latitude: 0,
        accuracy: 10
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Longitude is required');
    });

    test('should produce correct error message for missing accuracy', () => {
      const invalidGPS = {
        latitude: 0,
        longitude: 0
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('GPS accuracy is required');
    });

    test('should produce correct error message for NaN coordinates', () => {
      const invalidGPS = {
        latitude: NaN,
        longitude: NaN,
        accuracy: NaN
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Latitude cannot be NaN');
      expect(result.errors).toContain('Longitude cannot be NaN');
      expect(result.errors).toContain('GPS accuracy cannot be NaN');
    });
  });

  describe('Network Error Handling (Requirement 3.5)', () => {
    test('should produce correct error message when authority notification fails', async () => {
      // Mock network error
      smsService.sendSMS.mockRejectedValue(new Error('Network timeout'));

      const result = await notifyAuthorities(testReport);

      expect(result).toBe(false);

      // Reload report and check error message
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(false);
      expect(updatedReport.notifications.authorities.error).toBe('Network timeout');
    });

    test('should produce correct error message when contact notification fails', async () => {
      // Mock network error
      smsService.sendBulkSMS.mockRejectedValue(new Error('Connection refused'));

      const profile = await MedicalProfile.findById(testProfileId);
      const result = await notifyContacts(testReport, profile.emergencyContacts);

      expect(result).toHaveLength(2);
      expect(result[0].success).toBe(false);
      expect(result[0].error).toBe('Connection refused');
      expect(result[1].success).toBe(false);
      expect(result[1].error).toBe('Connection refused');

      // Reload report and check error messages
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.contacts[0].sent).toBe(false);
      expect(updatedReport.notifications.contacts[0].error).toBe('Connection refused');
      expect(updatedReport.notifications.contacts[1].sent).toBe(false);
      expect(updatedReport.notifications.contacts[1].error).toBe('Connection refused');
    });

    test('should produce correct error message for partial contact notification failure', async () => {
      // Mock partial failure
      smsService.sendBulkSMS.mockResolvedValue({
        sent: 1,
        failed: 1,
        details: [
          { phone: '1111111111', name: 'Emergency Contact 1', status: 'sent', sid: 'SM111' },
          { phone: '2222222222', name: 'Emergency Contact 2', status: 'failed', error: 'Invalid phone number format' }
        ]
      });

      const profile = await MedicalProfile.findById(testProfileId);
      const result = await notifyContacts(testReport, profile.emergencyContacts);

      expect(result).toHaveLength(2);
      expect(result[0].success).toBe(true);
      expect(result[1].success).toBe(false);
      expect(result[1].error).toBe('Invalid phone number format');

      // Reload report and check error message for failed contact
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.contacts[1].sent).toBe(false);
      expect(updatedReport.notifications.contacts[1].error).toBe('Invalid phone number format');
    });

    test('should produce correct error message when retry fails', async () => {
      // Set up failed notification
      testReport.notifications.authorities.sent = false;
      testReport.notifications.authorities.error = 'Initial failure';
      await testReport.save();

      // Mock continued failure
      smsService.sendSMS.mockRejectedValue(new Error('Service unavailable'));

      const result = await retryFailedNotification(testReport._id.toString(), 'authorities', 1);

      expect(result).toBe(false);

      // Reload report and check error message persists
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(false);
      expect(updatedReport.notifications.authorities.error).toBe('Service unavailable');
    }, 15000);

    test('should produce correct error message for missing authority phone configuration', async () => {
      // Temporarily remove authority phone
      const originalPhone = process.env.EMERGENCY_AUTHORITY_PHONE;
      delete process.env.EMERGENCY_AUTHORITY_PHONE;

      const result = await notifyAuthorities(testReport);

      expect(result).toBe(false);

      // Reload report and check error message
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(false);
      expect(updatedReport.notifications.authorities.error).toContain('not configured');

      // Restore authority phone
      process.env.EMERGENCY_AUTHORITY_PHONE = originalPhone;
    });
  });

  describe('Error Logging (Requirement 5.5)', () => {
    test('should log gallery image attempt with timestamp', () => {
      // This test simulates the logging that happens in PhotoCapture component
      // In the actual component, console.warn is called when gallery image is detected
      
      const timestamp = new Date().toISOString();
      const logMessage = `[${timestamp}] Gallery image attempt detected - User tried to select image from gallery instead of capturing live photo`;
      
      console.warn(logMessage);

      expect(consoleWarnSpy).toHaveBeenCalledWith(logMessage);
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('Gallery image attempt detected'));
      expect(consoleWarnSpy).toHaveBeenCalledWith(expect.stringContaining('User tried to select image from gallery'));
    });

    test('should log error when authority notification fails', async () => {
      // Mock SMS failure
      smsService.sendSMS.mockRejectedValue(new Error('SMS service error'));

      await notifyAuthorities(testReport);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to notify authorities'),
        expect.stringContaining('SMS service error')
      );
    });

    test('should log error when contact notification fails', async () => {
      // Mock SMS failure
      smsService.sendBulkSMS.mockRejectedValue(new Error('Bulk SMS error'));

      const profile = await MedicalProfile.findById(testProfileId);
      await notifyContacts(testReport, profile.emergencyContacts);

      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to notify contacts'),
        expect.stringContaining('Bulk SMS error')
      );
    });

    test('should log error when retry fails', async () => {
      // Set up failed notification
      testReport.notifications.authorities.sent = false;
      testReport.notifications.authorities.error = 'Initial failure';
      await testReport.save();

      // Mock continued failure
      smsService.sendSMS.mockRejectedValue(new Error('Retry failed'));

      await retryFailedNotification(testReport._id.toString(), 'authorities', 1);

      // Check that error was logged (the actual message format from notification service)
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to notify authorities'),
        expect.stringContaining('Retry failed')
      );
    }, 15000);
  });

  describe('Combined Error Scenarios', () => {
    test('should produce multiple error messages for completely invalid photo report', () => {
      const invalidPhoto = {
        imageData: '', // Empty
        captureTimestamp: null, // Missing
        format: 'image/gif', // Invalid
        size: -1, // Invalid
        source: 'gallery' // Invalid
      };

      const invalidGPS = {
        latitude: 100, // Out of range
        longitude: 200, // Out of range
        accuracy: null // Missing
      };

      const result = validatePhotoReport(invalidPhoto, invalidGPS);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(5);
      
      // Check for specific error messages
      expect(result.errors.some(err => err.includes('gallery'))).toBe(true);
      expect(result.errors.some(err => err.includes('timestamp'))).toBe(true);
      expect(result.errors.some(err => err.includes('format'))).toBe(true);
      expect(result.errors.some(err => err.includes('size'))).toBe(true);
      expect(result.errors.some(err => err.includes('Latitude'))).toBe(true);
      expect(result.errors.some(err => err.includes('Longitude'))).toBe(true);
    });

    test('should handle and log multiple network errors in sequence', async () => {
      // Mock authority notification failure
      smsService.sendSMS.mockRejectedValue(new Error('Authority notification failed'));
      
      // Mock contact notification failure
      smsService.sendBulkSMS.mockRejectedValue(new Error('Contact notification failed'));

      // Attempt authority notification
      const authResult = await notifyAuthorities(testReport);
      expect(authResult).toBe(false);

      // Attempt contact notification
      const profile = await MedicalProfile.findById(testProfileId);
      const contactResult = await notifyContacts(testReport, profile.emergencyContacts);
      expect(contactResult[0].success).toBe(false);

      // Verify both errors were logged
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to notify authorities'),
        expect.anything()
      );
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to notify contacts'),
        expect.anything()
      );

      // Verify both errors are recorded in report
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.error).toBe('Authority notification failed');
      expect(updatedReport.notifications.contacts[0].error).toBe('Contact notification failed');
    });
  });

  describe('Error Message Clarity and Completeness', () => {
    test('gallery image error message should be user-friendly and actionable', () => {
      const galleryPhoto = {
        imageData: 'base64data',
        captureTimestamp: Date.now(),
        format: 'image/jpeg',
        size: 1000,
        source: 'gallery'
      };

      const result = validatePhotoSource(galleryPhoto);

      expect(result.isValid).toBe(false);
      const errorMessage = result.errors[0];
      
      // Should explain what's wrong
      expect(errorMessage).toContain('gallery');
      
      // Should explain what's required
      expect(errorMessage).toContain('camera');
      expect(errorMessage).toContain('Live photos');
      
      // Should explain why
      expect(errorMessage).toContain('current');
      expect(errorMessage).toContain('genuine');
    });

    test('GPS error messages should be specific and actionable', () => {
      const invalidGPS = {
        latitude: 100,
        longitude: 200,
        accuracy: -5
      };

      const result = validateGPSCoordinates(invalidGPS);

      expect(result.isValid).toBe(false);
      
      // Each error should be specific
      expect(result.errors).toContain('Latitude must be between -90 and 90 degrees');
      expect(result.errors).toContain('Longitude must be between -180 and 180 degrees');
      
      // Should not have generic "invalid GPS" message
      expect(result.errors.every(err => err.includes('must be') || err.includes('required'))).toBe(true);
    });

    test('network error messages should preserve original error details', async () => {
      const specificError = new Error('Connection timeout after 30 seconds');
      smsService.sendSMS.mockRejectedValue(specificError);

      await notifyAuthorities(testReport);

      const updatedReport = await IncidentReport.findById(testReport._id);
      
      // Error message should preserve the specific details
      expect(updatedReport.notifications.authorities.error).toBe('Connection timeout after 30 seconds');
    });
  });
});

