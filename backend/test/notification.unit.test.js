const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const {
  notifyAuthorities,
  notifyContacts,
  retryFailedNotification,
  getNotificationStatus,
  formatReportMessage
} = require('../services/notification');
const smsService = require('../services/sms');

// Mock the SMS service
jest.mock('../services/sms');

describe('Notification Service - Unit Tests', () => {
  let testUserId;
  let testProfileId;
  let testReport;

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
    await User.deleteMany({ email: 'test-notification-unit@example.com' });

    // Create test user
    const testUser = new User({
      name: 'Test User',
      email: 'test-notification-unit@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });
    await testUser.save();
    testUserId = testUser._id;

    // Create test profile with emergency contacts
    const testProfile = new MedicalProfile({
      userId: testUserId,
      bloodType: 'O+',
      allergies: ['Peanuts', 'Shellfish'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [
        {
          name: 'John Doe',
          relationship: 'Spouse',
          phone: '1234567890'
        },
        {
          name: 'Jane Smith',
          relationship: 'Friend',
          phone: '0987654321'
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

    // Create a fresh test report for each test
    testReport = new IncidentReport({
      userId: testUserId,
      qrCodeId: 'TEST-QR-123',
      photo: {
        imageData: 'base64encodedimagedata',
        captureTimestamp: new Date(),
        format: 'image/jpeg',
        size: 50000,
        source: 'camera'
      },
      location: {
        type: 'Point',
        coordinates: [-122.4194, 37.7749], // San Francisco
        accuracy: 10
      },
      vehicleProfile: testProfileId
    });
    await testReport.save();
  });

  afterEach(async () => {
    // Clean up incident reports after each test
    await IncidentReport.deleteMany({});
  });

  describe('notifyAuthorities', () => {
    test('should successfully notify authorities and update report status', async () => {
      // Mock successful SMS send
      smsService.sendSMS.mockResolvedValue({
        sid: 'SM123456789',
        status: 'sent'
      });

      const result = await notifyAuthorities(testReport);

      // Verify SMS was sent
      expect(smsService.sendSMS).toHaveBeenCalledTimes(1);
      expect(smsService.sendSMS).toHaveBeenCalledWith(
        '+1234567890',
        expect.stringContaining('EMERGENCY ALERT')
      );

      // Verify result is true
      expect(result).toBe(true);

      // Reload report and verify notification status
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(true);
      expect(updatedReport.notifications.authorities.sentAt).toBeInstanceOf(Date);
      expect(updatedReport.notifications.authorities.error).toBeUndefined();
    });

    test('should handle SMS send failure and record error', async () => {
      // Mock SMS send failure
      smsService.sendSMS.mockRejectedValue(new Error('Twilio API error'));

      const result = await notifyAuthorities(testReport);

      // Verify SMS was attempted
      expect(smsService.sendSMS).toHaveBeenCalledTimes(1);

      // Verify result is false
      expect(result).toBe(false);

      // Reload report and verify error is recorded
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(false);
      expect(updatedReport.notifications.authorities.error).toBe('Twilio API error');
      expect(updatedReport.notifications.authorities.sentAt).toBeUndefined();
    });

    test('should handle missing authority phone number', async () => {
      // Temporarily remove authority phone
      const originalPhone = process.env.EMERGENCY_AUTHORITY_PHONE;
      delete process.env.EMERGENCY_AUTHORITY_PHONE;

      const result = await notifyAuthorities(testReport);

      // Verify result is false
      expect(result).toBe(false);

      // Reload report and verify error is recorded
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(false);
      expect(updatedReport.notifications.authorities.error).toContain('not configured');

      // Restore authority phone
      process.env.EMERGENCY_AUTHORITY_PHONE = originalPhone;
    });
  });

  describe('notifyContacts', () => {
    test('should successfully notify all contacts', async () => {
      // Mock successful bulk SMS send
      smsService.sendBulkSMS.mockResolvedValue({
        sent: 2,
        failed: 0,
        details: [
          { phone: '1234567890', name: 'John Doe', status: 'sent', sid: 'SM111' },
          { phone: '0987654321', name: 'Jane Smith', status: 'sent', sid: 'SM222' }
        ]
      });

      const profile = await MedicalProfile.findById(testProfileId);
      const result = await notifyContacts(testReport, profile.emergencyContacts);

      // Verify bulk SMS was sent
      expect(smsService.sendBulkSMS).toHaveBeenCalledTimes(1);
      expect(smsService.sendBulkSMS).toHaveBeenCalledWith(
        expect.arrayContaining([
          { phone: '1234567890', name: 'John Doe' },
          { phone: '0987654321', name: 'Jane Smith' }
        ]),
        expect.stringContaining('EMERGENCY ALERT')
      );

      // Verify result structure
      expect(result).toHaveLength(2);
      expect(result[0].success).toBe(true);
      expect(result[1].success).toBe(true);

      // Reload report and verify notification status
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.contacts).toHaveLength(2);
      expect(updatedReport.notifications.contacts[0].sent).toBe(true);
      expect(updatedReport.notifications.contacts[0].sentAt).toBeInstanceOf(Date);
      expect(updatedReport.notifications.contacts[1].sent).toBe(true);
      expect(updatedReport.notifications.contacts[1].sentAt).toBeInstanceOf(Date);
    });

    test('should handle partial failures - authorities succeed, some contacts fail', async () => {
      // Mock partial failure in bulk SMS
      smsService.sendBulkSMS.mockResolvedValue({
        sent: 1,
        failed: 1,
        details: [
          { phone: '1234567890', name: 'John Doe', status: 'sent', sid: 'SM111' },
          { phone: '0987654321', name: 'Jane Smith', status: 'failed', error: 'Invalid phone number' }
        ]
      });

      const profile = await MedicalProfile.findById(testProfileId);
      const result = await notifyContacts(testReport, profile.emergencyContacts);

      // Verify result structure
      expect(result).toHaveLength(2);
      expect(result[0].success).toBe(true);
      expect(result[0].error).toBeUndefined();
      expect(result[1].success).toBe(false);
      expect(result[1].error).toBe('Invalid phone number');

      // Reload report and verify notification status
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.contacts).toHaveLength(2);
      
      // First contact succeeded
      expect(updatedReport.notifications.contacts[0].sent).toBe(true);
      expect(updatedReport.notifications.contacts[0].sentAt).toBeInstanceOf(Date);
      expect(updatedReport.notifications.contacts[0].error).toBeUndefined();
      
      // Second contact failed
      expect(updatedReport.notifications.contacts[1].sent).toBe(false);
      expect(updatedReport.notifications.contacts[1].error).toBe('Invalid phone number');
      expect(updatedReport.notifications.contacts[1].sentAt).toBeUndefined();
    });

    test('should handle complete failure of bulk SMS', async () => {
      // Mock complete failure
      smsService.sendBulkSMS.mockRejectedValue(new Error('Network error'));

      const profile = await MedicalProfile.findById(testProfileId);
      const result = await notifyContacts(testReport, profile.emergencyContacts);

      // Verify result structure - all contacts should fail
      expect(result).toHaveLength(2);
      expect(result[0].success).toBe(false);
      expect(result[0].error).toBe('Network error');
      expect(result[1].success).toBe(false);
      expect(result[1].error).toBe('Network error');

      // Reload report and verify all contacts marked as failed
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.contacts).toHaveLength(2);
      expect(updatedReport.notifications.contacts[0].sent).toBe(false);
      expect(updatedReport.notifications.contacts[0].error).toBe('Network error');
      expect(updatedReport.notifications.contacts[1].sent).toBe(false);
      expect(updatedReport.notifications.contacts[1].error).toBe('Network error');
    });
  });

  describe('retryFailedNotification', () => {
    test('should successfully retry failed authority notification', async () => {
      // Set up failed notification
      testReport.notifications.authorities.sent = false;
      testReport.notifications.authorities.error = 'Initial failure';
      await testReport.save();

      // Mock successful retry
      smsService.sendSMS.mockResolvedValue({
        sid: 'SM123456789',
        status: 'sent'
      });

      const result = await retryFailedNotification(testReport._id.toString(), 'authorities', 1);

      // Verify result is true
      expect(result).toBe(true);

      // Reload report and verify notification status updated
      const updatedReport = await IncidentReport.findById(testReport._id);
      expect(updatedReport.notifications.authorities.sent).toBe(true);
      expect(updatedReport.notifications.authorities.sentAt).toBeInstanceOf(Date);
      expect(updatedReport.notifications.authorities.error).toBeUndefined();
    });

    test('should retry with exponential backoff on continued failure', async () => {
      // Set up failed notification
      testReport.notifications.authorities.sent = false;
      testReport.notifications.authorities.error = 'Initial failure';
      await testReport.save();

      // Mock continued failures
      smsService.sendSMS.mockRejectedValue(new Error('Persistent error'));

      const result = await retryFailedNotification(testReport._id.toString(), 'authorities', 1);

      // Verify result is false after all retries
      expect(result).toBe(false);

      // Verify SMS was attempted multiple times (initial + retries)
      expect(smsService.sendSMS.mock.calls.length).toBeGreaterThan(1);
    }, 15000);

    test('should successfully retry failed contact notification', async () => {
      const profile = await MedicalProfile.findById(testProfileId);
      const contactId = profile.emergencyContacts[0]._id.toString();

      // Set up failed contact notification
      testReport.notifications.contacts = [{
        contactId: profile.emergencyContacts[0]._id,
        contactName: profile.emergencyContacts[0].name,
        sent: false,
        error: 'Initial failure'
      }];
      await testReport.save();

      // Mock successful retry
      smsService.sendBulkSMS.mockResolvedValue({
        sent: 1,
        failed: 0,
        details: [
          { phone: '1234567890', name: 'John Doe', status: 'sent', sid: 'SM111' }
        ]
      });

      const result = await retryFailedNotification(testReport._id.toString(), contactId, 1);

      // Verify result is true
      expect(result).toBe(true);

      // Reload report and verify contact notification status updated
      const updatedReport = await IncidentReport.findById(testReport._id);
      const contactNotification = updatedReport.notifications.contacts.find(
        c => c.contactId.toString() === contactId
      );
      expect(contactNotification.sent).toBe(true);
      expect(contactNotification.sentAt).toBeInstanceOf(Date);
      expect(contactNotification.error).toBeUndefined();
    });

    test('should handle non-existent report', async () => {
      const fakeReportId = new mongoose.Types.ObjectId().toString();

      const result = await retryFailedNotification(fakeReportId, 'authorities', 1);

      // Verify result is false
      expect(result).toBe(false);
    }, 10000);

    test('should handle non-existent contact', async () => {
      const fakeContactId = new mongoose.Types.ObjectId().toString();

      // Set up report with no contacts
      testReport.notifications.contacts = [];
      await testReport.save();

      const result = await retryFailedNotification(testReport._id.toString(), fakeContactId, 1);

      // Verify result is false
      expect(result).toBe(false);
    }, 10000);
  });

  describe('getNotificationStatus', () => {
    test('should return complete notification status', async () => {
      // Set up report with notification data
      testReport.notifications.authorities.sent = true;
      testReport.notifications.authorities.sentAt = new Date();
      testReport.notifications.contacts = [
        {
          contactId: new mongoose.Types.ObjectId(),
          contactName: 'John Doe',
          sent: true,
          sentAt: new Date()
        },
        {
          contactId: new mongoose.Types.ObjectId(),
          contactName: 'Jane Smith',
          sent: false,
          error: 'Failed to send'
        }
      ];
      await testReport.save();

      const status = await getNotificationStatus(testReport._id.toString());

      // Verify status structure
      expect(status.reportId).toEqual(testReport._id);
      expect(status.authoritiesNotified).toBe(true);
      expect(status.contactsNotified).toBe(1);
      expect(status.totalContacts).toBe(2);
      expect(status.lastAttempt).toBeInstanceOf(Date);
      expect(status.details.authorities.sent).toBe(true);
      expect(status.details.contacts).toHaveLength(2);
    });

    test('should handle report with no notifications sent', async () => {
      const status = await getNotificationStatus(testReport._id.toString());

      // Verify status shows no notifications
      expect(status.authoritiesNotified).toBe(false);
      expect(status.contactsNotified).toBe(0);
      expect(status.totalContacts).toBe(0);
    });

    test('should throw error for non-existent report', async () => {
      const fakeReportId = new mongoose.Types.ObjectId().toString();

      await expect(getNotificationStatus(fakeReportId)).rejects.toThrow('Report not found');
    });
  });

  describe('formatReportMessage', () => {
    test('should format message with complete profile data', async () => {
      const profile = await MedicalProfile.findById(testProfileId);
      
      const message = formatReportMessage(testReport, profile);

      // Verify message contains all required information
      expect(message).toContain('EMERGENCY ALERT');
      expect(message).toContain(`Report ID: ${testReport._id}`);
      expect(message).toContain('Location:');
      expect(message).toContain('QR Code: TEST-QR-123');
      expect(message).toContain('Blood Type: O+');
      expect(message).toContain('Allergies: Peanuts, Shellfish');
      expect(message).toContain('Conditions: Diabetes');
    });

    test('should format message without profile data', () => {
      const message = formatReportMessage(testReport, null);

      // Verify message contains basic information
      expect(message).toContain('EMERGENCY ALERT');
      expect(message).toContain(`Report ID: ${testReport._id}`);
      expect(message).toContain('Location:');
      expect(message).toContain('QR Code: TEST-QR-123');
      
      // Should not contain profile-specific data
      expect(message).not.toContain('Blood Type:');
      expect(message).not.toContain('Allergies:');
    });

    test('should handle profile with empty arrays', async () => {
      const profile = await MedicalProfile.findById(testProfileId);
      profile.allergies = [];
      profile.conditions = [];
      
      const message = formatReportMessage(testReport, profile);

      // Verify message contains blood type but not empty arrays
      expect(message).toContain('Blood Type: O+');
      expect(message).not.toContain('Allergies:');
      expect(message).not.toContain('Conditions:');
    });
  });
});

