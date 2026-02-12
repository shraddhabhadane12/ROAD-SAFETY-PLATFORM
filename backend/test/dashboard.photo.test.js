const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const QRCode = require('../models/QRCode');
const MedicalProfile = require('../models/MedicalProfile');
const EmergencyAlert = require('../models/EmergencyAlert');
const IncidentReport = require('../models/IncidentReport');
const jwt = require('jsonwebtoken');

describe('Dashboard Photo Display Tests', () => {
  let authorityToken;
  let testUser;
  let testQRCode;
  let testMedicalProfile;
  let testIncidentReport;
  let testAlert;

  beforeAll(async () => {
    // Create authority user and token
    const authorityUser = new User({
      name: 'Test Authority',
      email: `authority-${Date.now()}@test.com`,
      phone: '9999999999',
      password: 'hashedpassword',
      role: 'authority'
    });
    await authorityUser.save();

    authorityToken = jwt.sign(
      { id: authorityUser._id, role: 'authority' },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    // Create test user
    testUser = new User({
      name: 'Test User',
      email: `user-${Date.now()}@test.com`,
      phone: '9876543210',
      password: 'hashedpassword'
    });
    await testUser.save();

    // Create QR code
    testQRCode = new QRCode({
      userId: testUser._id,
      token: `test-token-${Date.now()}`,
      qrImageUrl: 'https://example.com/qr-code.png'
    });
    await testQRCode.save();

    // Create medical profile
    testMedicalProfile = new MedicalProfile({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['Penicillin'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [
        {
          name: 'Emergency Contact',
          phone: '9876543210',
          relationship: 'Spouse'
        }
      ]
    });
    await testMedicalProfile.save();

    // Create incident report with photo
    testIncidentReport = new IncidentReport({
      userId: testUser._id,
      qrCodeId: testQRCode.token,
      photo: {
        imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', // Sample base64
        captureTimestamp: new Date(),
        format: 'image/jpeg',
        size: 1024,
        source: 'camera'
      },
      location: {
        type: 'Point',
        coordinates: [77.209, 28.6139], // [longitude, latitude]
        accuracy: 10
      },
      vehicleProfile: testMedicalProfile._id,
      status: 'sent'
    });
    await testIncidentReport.save();

    // Create alert linked to incident report
    testAlert = new EmergencyAlert({
      alertNumber: await EmergencyAlert.generateAlertNumber(),
      qrToken: testQRCode.token,
      location: {
        lat: 28.6139,
        lng: 77.209
      },
      status: 'active',
      incidentReportId: testIncidentReport._id
    });
    await testAlert.save();
  });

  afterAll(async () => {
    // Clean up test data
    await User.deleteMany({ email: /test\.com$/ });
    await QRCode.deleteMany({ token: /^test-token-/ });
    if (testUser && testUser._id) {
      await MedicalProfile.deleteMany({ userId: testUser._id });
      await IncidentReport.deleteMany({ userId: testUser._id });
    }
    if (testAlert && testAlert.alertNumber) {
      await EmergencyAlert.deleteMany({ alertNumber: testAlert.alertNumber });
    }
  });

  describe('GET /api/dashboard/alerts with photo data', () => {
    it('should include incident report photo data in alert response', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.alerts).toBeDefined();
      expect(Array.isArray(response.body.alerts)).toBe(true);

      // Find our test alert
      const alert = response.body.alerts.find(a => a.alertNumber === testAlert.alertNumber);
      expect(alert).toBeDefined();

      // Verify incident report data is included
      expect(alert.incidentReport).toBeDefined();
      expect(alert.incidentReport.id).toBe(testIncidentReport._id.toString());

      // Verify photo data
      expect(alert.incidentReport.photo).toBeDefined();
      expect(alert.incidentReport.photo.imageData).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
      expect(alert.incidentReport.photo.format).toBe('image/jpeg');
      expect(alert.incidentReport.photo.size).toBe(1024);
      expect(alert.incidentReport.photo.captureTimestamp).toBeDefined();

      // Verify location data
      expect(alert.incidentReport.location).toBeDefined();
      expect(alert.incidentReport.location.coordinates).toEqual([77.209, 28.6139]);
      expect(alert.incidentReport.location.accuracy).toBe(10);
    });

    it('should handle alerts without incident reports gracefully', async () => {
      // Create alert without incident report
      const alertWithoutReport = new EmergencyAlert({
        alertNumber: await EmergencyAlert.generateAlertNumber(),
        qrToken: testQRCode.token,
        location: {
          lat: 28.6139,
          lng: 77.209
        },
        status: 'active'
        // No incidentReportId
      });
      await alertWithoutReport.save();

      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      
      // Find the alert without incident report
      const alert = response.body.alerts.find(a => a.alertNumber === alertWithoutReport.alertNumber);
      expect(alert).toBeDefined();
      expect(alert.incidentReport).toBeUndefined();

      // Clean up
      await EmergencyAlert.deleteOne({ _id: alertWithoutReport._id });
    });
  });
});
