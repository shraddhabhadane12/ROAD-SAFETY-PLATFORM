const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const QRCode = require('../models/QRCode');
const EmergencyAlert = require('../models/EmergencyAlert');
const { sendBulkSMS } = require('../services/sms');

// Mock the SMS service
jest.mock('../services/sms');

describe('POST /api/alert/trigger', () => {
  let testUser;
  let testProfile;
  let testQRCode;

  beforeEach(async () => {
    // Clear all collections
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});

    // Create test user
    testUser = await User.create({
      name: 'Test Victim',
      email: 'victim@test.com',
      phone: '9876543210',
      password: 'password123'
    });

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['Penicillin'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [
        {
          name: 'Emergency Contact 1',
          phone: '9876543211',
          relationship: 'Spouse'
        },
        {
          name: 'Emergency Contact 2',
          phone: '9876543212',
          relationship: 'Parent'
        }
      ]
    });

    // Create test QR code
    testQRCode = await QRCode.create({
      token: 'a'.repeat(32),
      userId: testUser._id,
      qrImageUrl: 'data:image/png;base64,test'
    });

    // Mock SMS service to return success
    sendBulkSMS.mockResolvedValue({
      sent: 2,
      failed: 0,
      details: [
        { phone: '+919876543211', name: 'Emergency Contact 1', status: 'sent', sid: 'SM123' },
        { phone: '+919876543212', name: 'Emergency Contact 2', status: 'sent', sid: 'SM124' }
      ]
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe('Validation', () => {
    it('should reject request without qrToken', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          location: { lat: 19.0760, lng: 72.8777 }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_FIELDS');
    });

    it('should reject request without location', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_FIELDS');
    });

    it('should reject request with invalid latitude', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 91, lng: 72.8777 }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_LATITUDE');
    });

    it('should reject request with invalid longitude', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0760, lng: 181 }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_LONGITUDE');
    });

    it('should reject request with invalid QR token', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: 'invalid_token',
          location: { lat: 19.0760, lng: 72.8777 }
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_QR_TOKEN');
    });
  });

  describe('Alert Creation', () => {
    it('should create emergency alert with valid data', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0760, lng: 72.8777 }
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.alertNumber).toBe('A001');
      expect(response.body.smsStatus.sent).toBe(2);
      expect(response.body.smsStatus.failed).toBe(0);

      // Verify alert was saved to database
      const alert = await EmergencyAlert.findOne({ alertNumber: 'A001' });
      expect(alert).toBeTruthy();
      expect(alert.qrToken).toBe(testQRCode.token);
      expect(alert.location.lat).toBe(19.0760);
      expect(alert.location.lng).toBe(72.8777);
      expect(alert.status).toBe('active');
      expect(alert.smsDeliveryStatus.sent).toBe(2);
      expect(alert.smsDeliveryStatus.failed).toBe(0);
    });

    it('should generate sequential alert numbers', async () => {
      // Create first alert
      const response1 = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0760, lng: 72.8777 }
        });

      expect(response1.body.alertNumber).toBe('A001');

      // Create second alert
      const response2 = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0761, lng: 72.8778 }
        });

      expect(response2.body.alertNumber).toBe('A002');
    });
  });

  describe('SMS Delivery', () => {
    it('should send SMS to all emergency contacts', async () => {
      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0760, lng: 72.8777 }
        });

      expect(response.status).toBe(201);
      expect(sendBulkSMS).toHaveBeenCalledTimes(1);

      // Verify SMS was called with correct recipients
      const smsCall = sendBulkSMS.mock.calls[0];
      const recipients = smsCall[0];
      const message = smsCall[1];

      expect(recipients).toHaveLength(2);
      expect(recipients[0].phone).toBe('+919876543211');
      expect(recipients[0].name).toBe('Emergency Contact 1');
      expect(recipients[1].phone).toBe('+919876543212');
      expect(recipients[1].name).toBe('Emergency Contact 2');

      // Verify SMS message content
      expect(message).toContain('🚨 EMERGENCY ALERT 🚨');
      expect(message).toContain('Test Victim');
      expect(message).toContain('https://www.google.com/maps?q=19.076,72.8777');
      expect(message).toContain('A001');
    });

    it('should handle partial SMS failures and continue processing', async () => {
      // Mock partial failure - one contact succeeds, one fails
      sendBulkSMS.mockResolvedValue({
        sent: 1,
        failed: 1,
        details: [
          { phone: '+919876543211', name: 'Emergency Contact 1', status: 'sent', sid: 'SM123' },
          { phone: '+919876543212', name: 'Emergency Contact 2', status: 'failed', error: 'Invalid number' }
        ]
      });

      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0760, lng: 72.8777 }
        });

      // Verify system continues and returns partial success
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.alertNumber).toBe('A001');
      expect(response.body.smsStatus.sent).toBe(1);
      expect(response.body.smsStatus.failed).toBe(1);

      // Verify alert was still created and saved with correct status
      const alert = await EmergencyAlert.findOne({ alertNumber: 'A001' });
      expect(alert).toBeTruthy();
      expect(alert.status).toBe('active');
      expect(alert.smsDeliveryStatus.sent).toBe(1);
      expect(alert.smsDeliveryStatus.failed).toBe(1);

      // Verify SMS service was called with all contacts (not stopped after first failure)
      expect(sendBulkSMS).toHaveBeenCalledTimes(1);
      const smsCall = sendBulkSMS.mock.calls[0];
      const recipients = smsCall[0];
      expect(recipients).toHaveLength(2);
    });

    it('should continue processing even when first contact fails', async () => {
      // Mock scenario where first contact fails but second succeeds
      sendBulkSMS.mockResolvedValue({
        sent: 1,
        failed: 1,
        details: [
          { phone: '+919876543211', name: 'Emergency Contact 1', status: 'failed', error: 'Network timeout' },
          { phone: '+919876543212', name: 'Emergency Contact 2', status: 'sent', sid: 'SM125' }
        ]
      });

      const response = await request(app)
        .post('/api/alert/trigger')
        .send({
          qrToken: testQRCode.token,
          location: { lat: 19.0760, lng: 72.8777 }
        });

      // Verify system still succeeds with partial delivery
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.smsStatus.sent).toBe(1);
      expect(response.body.smsStatus.failed).toBe(1);

      // Verify both contacts were attempted
      expect(sendBulkSMS).toHaveBeenCalledTimes(1);
      const recipients = sendBulkSMS.mock.calls[0][0];
      expect(recipients).toHaveLength(2);
    });
  });
});

