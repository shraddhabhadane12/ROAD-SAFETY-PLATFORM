/**
 * Unit Tests for Incident Report Service
 * Tests report creation, vehicle profile attachment, and encryption
 */

const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const MedicalProfile = require('../models/MedicalProfile');
const User = require('../models/User');
const {
  createReport,
  attachVehicleProfile,
  encryptReportData,
  decryptReportData
} = require('../services/incidentReport');

describe('Incident Report Service - Unit Tests', () => {
  let testUser;
  let testProfile;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/emergency-test');
    }
  });

  beforeEach(async () => {
    // Clear collections
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});

    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      phone: '1234567890',
      password: 'password123'
    });

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['Peanuts'],
      medications: ['Aspirin'],
      conditions: ['Asthma'],
      emergencyContacts: [{
        name: 'Emergency Contact',
        phone: '9876543210',
        relationship: 'Spouse'
      }]
    });
  });

  afterAll(async () => {
    // Clean up
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
    
    // Close MongoDB connection
    await mongoose.connection.close();
  });

  describe('createReport()', () => {
    test('should create incident report with valid data', async () => {
      const reportData = {
        userId: testUser._id.toString(),
        photo: {
          imageData: 'base64encodedimagedata',
          captureTimestamp: Date.now(),
          format: 'image/jpeg',
          size: 50000,
          source: 'camera'
        },
        gps: {
          latitude: 40.7128,
          longitude: -74.0060,
          accuracy: 10
        },
        qrCodeId: 'test-qr-code-123'
      };

      const report = await createReport(reportData);

      expect(report).toBeDefined();
      expect(report.userId.toString()).toBe(testUser._id.toString());
      expect(report.qrCodeId).toBe('test-qr-code-123');
      // Photo data should be encrypted (not plaintext)
      expect(report.photo.imageData).not.toBe('base64encodedimagedata');
      expect(report.photo.imageData).toContain(':'); // Encrypted format: iv:encryptedData
      expect(report.photo.format).toBe('image/jpeg');
      expect(report.photo.source).toBe('camera');
      expect(report.location.type).toBe('Point');
      expect(report.location.coordinates).toEqual([-74.0060, 40.7128]); // [longitude, latitude]
      expect(report.location.accuracy).toBe(10);
      expect(report.vehicleProfile._id.toString()).toBe(testProfile._id.toString());
      expect(report.status).toBe('pending');
    });

    test('should throw error when userId is missing', async () => {
      const reportData = {
        photo: {
          imageData: 'base64encodedimagedata',
          captureTimestamp: Date.now(),
          format: 'image/jpeg',
          size: 50000,
          source: 'camera'
        },
        gps: {
          latitude: 40.7128,
          longitude: -74.0060,
          accuracy: 10
        },
        qrCodeId: 'test-qr-code-123'
      };

      try {
        await createReport(reportData);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('User ID is required');
      }
    });

    test('should throw error when photo is missing', async () => {
      const reportData = {
        userId: testUser._id.toString(),
        gps: {
          latitude: 40.7128,
          longitude: -74.0060,
          accuracy: 10
        },
        qrCodeId: 'test-qr-code-123'
      };

      try {
        await createReport(reportData);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('Photo data is required');
      }
    });

    test('should throw error when GPS is missing', async () => {
      const reportData = {
        userId: testUser._id.toString(),
        photo: {
          imageData: 'base64encodedimagedata',
          captureTimestamp: Date.now(),
          format: 'image/jpeg',
          size: 50000,
          source: 'camera'
        },
        qrCodeId: 'test-qr-code-123'
      };

      try {
        await createReport(reportData);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('GPS coordinates are required');
      }
    });

    test('should throw error when vehicle profile not found', async () => {
      // Create user without profile
      const userWithoutProfile = await User.create({
        name: 'No Profile User',
        email: 'noprofile@example.com',
        phone: '5555555555',
        password: 'password123'
      });

      const reportData = {
        userId: userWithoutProfile._id.toString(),
        photo: {
          imageData: 'base64encodedimagedata',
          captureTimestamp: Date.now(),
          format: 'image/jpeg',
          size: 50000,
          source: 'camera'
        },
        gps: {
          latitude: 40.7128,
          longitude: -74.0060,
          accuracy: 10
        },
        qrCodeId: 'test-qr-code-123'
      };

      try {
        await createReport(reportData);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('Vehicle profile not found for user');
      }
    });
  });

  describe('attachVehicleProfile()', () => {
    test('should attach vehicle profile to report', async () => {
      // Create a report without vehicle profile
      const report = new IncidentReport({
        userId: testUser._id,
        qrCodeId: 'test-qr-123',
        photo: {
          imageData: 'base64data',
          captureTimestamp: new Date(),
          format: 'image/jpeg',
          size: 50000,
          source: 'camera'
        },
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128],
          accuracy: 10
        },
        vehicleProfile: null,
        status: 'pending'
      });

      const updatedReport = await attachVehicleProfile(report, testUser._id.toString());

      expect(updatedReport.vehicleProfile.toString()).toBe(testProfile._id.toString());
    });

    test('should throw error when report is missing', async () => {
      try {
        await attachVehicleProfile(null, testUser._id.toString());
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('Report is required');
      }
    });

    test('should throw error when userId is missing', async () => {
      const report = new IncidentReport({
        userId: testUser._id,
        qrCodeId: 'test-qr-123',
        photo: {
          imageData: 'base64data',
          captureTimestamp: new Date(),
          format: 'image/jpeg',
          size: 50000,
          source: 'camera'
        },
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128],
          accuracy: 10
        },
        status: 'pending'
      });

      try {
        await attachVehicleProfile(report, null);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('User ID is required');
      }
    });
  });

  describe('encryptReportData() and decryptReportData()', () => {
    test('should encrypt and decrypt photo image data', async () => {
      const originalData = 'base64encodedimagedata';
      const report = {
        photo: {
          imageData: originalData,
          format: 'image/jpeg',
          size: 50000
        }
      };

      // Encrypt
      const encryptedReport = await encryptReportData(report);
      expect(encryptedReport.photo.imageData).not.toBe(originalData);
      expect(encryptedReport.photo.imageData).toContain(':'); // IV:encrypted format

      // Decrypt
      const decryptedReport = await decryptReportData(encryptedReport);
      expect(decryptedReport.photo.imageData).toBe(originalData);
    });

    test('should handle report without photo data', async () => {
      const report = {
        userId: testUser._id,
        qrCodeId: 'test-qr-123'
      };

      const encryptedReport = await encryptReportData(report);
      expect(encryptedReport).toEqual(report);
    });

    test('should throw error when encrypting null report', async () => {
      try {
        await encryptReportData(null);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('Report is required');
      }
    });

    test('should throw error when decrypting null report', async () => {
      try {
        await decryptReportData(null);
        fail('Should have thrown error');
      } catch (error) {
        expect(error.message).toBe('Encrypted report is required');
      }
    });
  });
});

