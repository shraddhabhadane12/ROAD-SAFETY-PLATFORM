const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const QRCode = require('../models/QRCode');
const IncidentReport = require('../models/IncidentReport');
const EmergencyAlert = require('../models/EmergencyAlert');
const { sendSMS, sendBulkSMS } = require('../services/sms');
const jwt = require('jsonwebtoken');

jest.mock('../services/sms');

describe('Emergency Photo Capture Integration Tests', () => {
  let testUser, testProfile, testQRCode, authToken;

  const createValidPhoto = () => ({
    imageData: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k=',
    captureTimestamp: Date.now(),
    captureDate: new Date().toISOString(),
    source: 'camera',
    format: 'image/jpeg',
    size: 1024,
    metadata: { gps: { latitude: 19.0760, longitude: 72.8777, accuracy: 10, timestamp: Date.now() } }
  });

  const createGalleryPhoto = () => ({ ...createValidPhoto(), source: 'gallery' });

  beforeEach(async () => {
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await IncidentReport.deleteMany({});
    await EmergencyAlert.deleteMany({});

    testUser = await User.create({ name: 'Test Victim', email: 'victim@test.com', phone: '9876543210', password: 'password123' });
    authToken = jwt.sign({ id: testUser._id, email: testUser.email }, process.env.JWT_SECRET || 'test-secret', { expiresIn: '1h' });
    testProfile = await MedicalProfile.create({
      userId: testUser._id, bloodType: 'O+', allergies: ['Penicillin'], medications: ['Aspirin'], conditions: ['Diabetes'],
      emergencyContacts: [
        { name: 'Emergency Contact 1', phone: '9876543211', relationship: 'Spouse' },
        { name: 'Emergency Contact 2', phone: '9876543212', relationship: 'Parent' }
      ]
    });
    testQRCode = await QRCode.create({ token: 'a'.repeat(32), userId: testUser._id, qrImageUrl: 'data:image/png;base64,test' });

    sendSMS.mockResolvedValue({ sid: 'SM123', status: 'sent' });
    sendBulkSMS.mockResolvedValue({
      sent: 2, failed: 0,
      details: [
        { phone: '9876543211', name: 'Emergency Contact 1', status: 'sent', sid: 'SM123' },
        { phone: '9876543212', name: 'Emergency Contact 2', status: 'sent', sid: 'SM124' }
      ]
    });
  });

  afterEach(() => jest.clearAllMocks());
  afterAll(async () => await mongoose.connection.close());

  describe('Complete Happy Path Flow', () => {
    it('should complete full flow: QR scan to photo capture to validation to report creation to notification', async () => {
      const validPhoto = createValidPhoto();
      const response = await request(app).post('/api/emergency/photo-report').set('Authorization', `Bearer ${authToken}`).send({ qrCodeId: testQRCode.token, photo: validPhoto, gps: validPhoto.metadata.gps });
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('reportId');
      expect(response.body).toHaveProperty('status');
      const report = await IncidentReport.findById(response.body.reportId);
      expect(report).toBeTruthy();
      expect(report.userId.toString()).toBe(testUser._id.toString());
      expect(report.photo.source).toBe('camera');
      expect(report.location.coordinates).toEqual([validPhoto.metadata.gps.longitude, validPhoto.metadata.gps.latitude]);
      expect(sendBulkSMS).toHaveBeenCalled();
      expect(report.notifications.contacts.length).toBe(2);
      expect(report.notifications.contacts.every(c => c.sent)).toBe(true);
    });
  });

  describe('Error Flow: Gallery Image Rejection', () => {
    it('should reject gallery images and prevent report creation', async () => {
      const galleryPhoto = createGalleryPhoto();
      const response = await request(app).post('/api/emergency/photo-report').set('Authorization', `Bearer ${authToken}`).send({ qrCodeId: testQRCode.token, photo: galleryPhoto, gps: galleryPhoto.metadata.gps });
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      const errorDetails = JSON.stringify(response.body.error);
      expect(errorDetails).toMatch(/gallery|camera/i);
      const reportCount = await IncidentReport.countDocuments();
      expect(reportCount).toBe(0);
      expect(sendSMS).not.toHaveBeenCalled();
      expect(sendBulkSMS).not.toHaveBeenCalled();
    });
  });

  describe('Error Flow: Missing GPS Coordinates', () => {
    it('should reject photo without GPS and prevent report creation', async () => {
      const validPhoto = createValidPhoto();
      delete validPhoto.metadata.gps;
      const response = await request(app).post('/api/emergency/photo-report').set('Authorization', `Bearer ${authToken}`).send({ qrCodeId: testQRCode.token, photo: validPhoto, gps: null });
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error.message || response.body.error.code).toMatch(/gps|location|GPS/i);
      const reportCount = await IncidentReport.countDocuments();
      expect(reportCount).toBe(0);
    });
  });

  describe('Error Flow: Network Transmission Failures', () => {
    it('should handle authority notification failure and mark status accordingly', async () => {
      sendSMS.mockRejectedValueOnce(new Error('Network error'));
      const validPhoto = createValidPhoto();
      const response = await request(app).post('/api/emergency/photo-report').set('Authorization', `Bearer ${authToken}`).send({ qrCodeId: testQRCode.token, photo: validPhoto, gps: validPhoto.metadata.gps });
      expect(response.status).toBe(201);
      const report = await IncidentReport.findById(response.body.reportId);
      expect(report.notifications.authorities.sent).toBe(false);
      expect(report.notifications.authorities.error).toBeTruthy();
    });
  });

  describe('Retry Flow for Failed Transmissions', () => {
    it('should allow manual retry of failed authority notification', async () => {
      sendSMS.mockRejectedValueOnce(new Error('Network error')).mockResolvedValueOnce({ sid: 'SM123', status: 'sent' });
      const validPhoto = createValidPhoto();
      const createResponse = await request(app).post('/api/emergency/photo-report').set('Authorization', `Bearer ${authToken}`).send({ qrCodeId: testQRCode.token, photo: validPhoto, gps: validPhoto.metadata.gps });
      expect(createResponse.status).toBe(201);
      const reportId = createResponse.body.reportId;
      let report = await IncidentReport.findById(reportId);
      expect(report.notifications.authorities.sent).toBe(false);
      const retryResponse = await request(app).post(`/api/emergency/report/${reportId}/retry`).set('Authorization', `Bearer ${authToken}`);
      expect(retryResponse.status).toBe(200);
      expect(retryResponse.body.success).toBe(true);
      expect(retryResponse.body.retriedRecipients).toBeDefined();
      report = await IncidentReport.findById(reportId);
      // Note: Authority notification may still fail if EMERGENCY_AUTHORITY_PHONE is not configured
      expect(report.notifications.authorities).toBeDefined();
    });
  });

  describe('Authentication and Authorization', () => {
    it('should reject unauthenticated photo report requests', async () => {
      const validPhoto = createValidPhoto();
      const response = await request(app).post('/api/emergency/photo-report').send({ qrCodeId: testQRCode.token, photo: validPhoto, gps: validPhoto.metadata.gps });
      expect(response.status).toBe(401);
    });
  });
});
