/**
 * Unit Tests for Security Features
 * Tests authentication, authorization, and encryption
 * Requirements: 4.3, 4.4
 */

const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { authenticateJWT, authorizeReportAccess } = require('../middleware/auth');
const { enforceHTTPS, setSecurityHeaders } = require('../middleware/httpsEnforcement');
const { encryptData, decryptData, encryptReportData, decryptReportData } = require('../services/incidentReport');
const IncidentReport = require('../models/IncidentReport');
const MedicalProfile = require('../models/MedicalProfile');
const User = require('../models/User');

// Load environment variables
require('dotenv').config();

// JWT secret for testing
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-development';

// Ensure JWT_SECRET is set
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = JWT_SECRET;
}

// Helper function to generate JWT token
const generateAuthToken = (userId, email, role = 'user') => {
  return jwt.sign(
    { id: userId, email: email, role: role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
};

// Create test app for middleware testing
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  return app;
};

describe('Security Unit Tests', () => {
  // Connect to test database for authorization tests
  beforeAll(async () => {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  describe('Authentication Middleware - authenticateJWT', () => {
    let app;

    beforeAll(() => {
      app = createTestApp();
      
      // Test route protected by JWT authentication
      app.get('/test/protected', authenticateJWT, (req, res) => {
        res.json({
          success: true,
          user: req.user
        });
      });
    });

    test('should reject request without authentication token', async () => {
      const response = await request(app)
        .get('/test/protected');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
      expect(response.body.error.message).toBe('Authentication token is required');
    });

    test('should reject request with invalid token format', async () => {
      const response = await request(app)
        .get('/test/protected')
        .set('Authorization', 'InvalidFormat token123');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    test('should reject request with malformed token', async () => {
      const response = await request(app)
        .get('/test/protected')
        .set('Authorization', 'Bearer invalid.token.here');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
      expect(response.body.error.message).toBe('Invalid authentication token');
    });

    test('should reject request with expired token', async () => {
      // Create an expired token (expired 1 second ago)
      const expiredToken = jwt.sign(
        { id: 'user123', email: 'test@example.com' },
        JWT_SECRET,
        { expiresIn: '0s' } // Expires immediately
      );

      // Wait a moment to ensure token is expired
      await new Promise(resolve => setTimeout(resolve, 100));

      const response = await request(app)
        .get('/test/protected')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('EXPIRED_TOKEN');
      expect(response.body.error.message).toBe('Authentication token has expired');
    });

    test('should accept request with valid token', async () => {
      const validToken = generateAuthToken('user123', 'test@example.com');

      const response = await request(app)
        .get('/test/protected')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user).toBeDefined();
      expect(response.body.user.id).toBe('user123');
      expect(response.body.user.email).toBe('test@example.com');
    });

    test('should attach user info to request object', async () => {
      const validToken = generateAuthToken('user456', 'user@example.com', 'user');

      const response = await request(app)
        .get('/test/protected')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.id).toBe('user456');
      expect(response.body.user.email).toBe('user@example.com');
      expect(response.body.user.role).toBe('user');
    });
  });

  describe('Authorization Middleware - authorizeReportAccess', () => {
    let testUser;
    let unauthorizedUser;
    let authorityUser;
    let emergencyContactUser;
    let testProfile;
    let testReport;

    beforeEach(async () => {
      // Clear collections before each test
      await IncidentReport.deleteMany({});
      await MedicalProfile.deleteMany({});
      await User.deleteMany({});

      // Create test users
      testUser = await User.create({
        name: 'Report Owner',
        email: 'owner@example.com',
        phone: '1234567890',
        password: 'password123'
      });

      unauthorizedUser = await User.create({
        name: 'Unauthorized User',
        email: 'unauthorized@example.com',
        phone: '9999999999',
        password: 'password456'
      });

      authorityUser = await User.create({
        name: 'Authority User',
        email: 'authority@example.com',
        phone: '5555555555',
        password: 'password789',
        role: 'authority'
      });

      emergencyContactUser = await User.create({
        name: 'Emergency Contact',
        email: 'contact@example.com',
        phone: '1111111111',
        password: 'password999'
      });

      // Create medical profile with emergency contact
      testProfile = await MedicalProfile.create({
        userId: testUser._id,
        bloodType: 'O+',
        allergies: [],
        medications: [],
        emergencyContacts: [
          {
            name: 'Emergency Contact',
            phone: '1111111111', // Matches emergencyContactUser phone
            relationship: 'Friend'
          }
        ]
      });

      // Create test incident report
      testReport = await IncidentReport.create({
        userId: testUser._id,
        qrCodeId: 'test-qr-123',
        photo: {
          imageData: 'encrypted:data',
          captureTimestamp: new Date(),
          format: 'image/jpeg',
          size: 1024,
          source: 'camera'
        },
        location: {
          type: 'Point',
          coordinates: [-74.0060, 40.7128],
          accuracy: 10
        },
        vehicleProfile: testProfile._id,
        status: 'sent',
        notifications: {
          authorities: { sent: true },
          contacts: []
        }
      });
    });

    afterEach(async () => {
      await IncidentReport.deleteMany({});
      await MedicalProfile.deleteMany({});
      await User.deleteMany({});
    });

    test('should deny access to unauthorized user', async () => {
      const app = createTestApp();
      
      app.get('/test/report/:reportId', authenticateJWT, authorizeReportAccess, (req, res) => {
        res.json({ success: true, report: req.report });
      });

      const unauthorizedToken = generateAuthToken(
        unauthorizedUser._id.toString(),
        unauthorizedUser.email
      );

      const response = await request(app)
        .get(`/test/report/${testReport._id}`)
        .set('Authorization', `Bearer ${unauthorizedToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toContain('do not have permission');
    });

    test('should allow access to report owner', async () => {
      const app = createTestApp();
      
      app.get('/test/report/:reportId', authenticateJWT, authorizeReportAccess, (req, res) => {
        res.json({ success: true, report: req.report });
      });

      const ownerToken = generateAuthToken(
        testUser._id.toString(),
        testUser.email
      );

      const response = await request(app)
        .get(`/test/report/${testReport._id}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toBeDefined();
    });

    test('should allow access to emergency authority', async () => {
      const app = createTestApp();
      
      app.get('/test/report/:reportId', authenticateJWT, authorizeReportAccess, (req, res) => {
        res.json({ success: true, report: req.report });
      });

      const authorityToken = generateAuthToken(
        authorityUser._id.toString(),
        authorityUser.email,
        'authority'
      );

      const response = await request(app)
        .get(`/test/report/${testReport._id}`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toBeDefined();
    });

    test('should allow access to designated emergency contact', async () => {
      const app = createTestApp();
      
      app.get('/test/report/:reportId', authenticateJWT, authorizeReportAccess, (req, res) => {
        res.json({ success: true, report: req.report });
      });

      const contactToken = generateAuthToken(
        emergencyContactUser._id.toString(),
        emergencyContactUser.email
      );

      const response = await request(app)
        .get(`/test/report/${testReport._id}`)
        .set('Authorization', `Bearer ${contactToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toBeDefined();
    });

    test('should return 400 for invalid report ID format', async () => {
      const app = createTestApp();
      
      app.get('/test/report/:reportId', authenticateJWT, authorizeReportAccess, (req, res) => {
        res.json({ success: true, report: req.report });
      });

      const ownerToken = generateAuthToken(
        testUser._id.toString(),
        testUser.email
      );

      const response = await request(app)
        .get('/test/report/invalid-id')
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_REPORT_ID');
    });

    test('should return 404 for non-existent report', async () => {
      const app = createTestApp();
      
      app.get('/test/report/:reportId', authenticateJWT, authorizeReportAccess, (req, res) => {
        res.json({ success: true, report: req.report });
      });

      const ownerToken = generateAuthToken(
        testUser._id.toString(),
        testUser.email
      );

      const nonExistentId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .get(`/test/report/${nonExistentId}`)
        .set('Authorization', `Bearer ${ownerToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REPORT_NOT_FOUND');
    });
  });

  describe('HTTPS Enforcement Middleware', () => {
    let app;

    beforeEach(() => {
      app = createTestApp();
      
      app.get('/test/secure', enforceHTTPS, (req, res) => {
        res.json({ success: true, message: 'Secure endpoint' });
      });
    });

    test('should allow HTTPS requests in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = await request(app)
        .get('/test/secure')
        .set('x-forwarded-proto', 'https');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      process.env.NODE_ENV = originalEnv;
    });

    test('should block HTTP requests in production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const response = await request(app)
        .get('/test/secure')
        .set('x-forwarded-proto', 'http');

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('HTTPS_REQUIRED');
      expect(response.body.error.message).toContain('HTTPS is required');

      process.env.NODE_ENV = originalEnv;
    });

    test('should allow HTTP requests in development', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const response = await request(app)
        .get('/test/secure');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      process.env.NODE_ENV = originalEnv;
    });

    test('should allow HTTP requests in test environment', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'test';

      const response = await request(app)
        .get('/test/secure');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Security Headers Middleware', () => {
    let app;

    beforeEach(() => {
      app = createTestApp();
      
      app.get('/test/headers', setSecurityHeaders, (req, res) => {
        res.json({ success: true });
      });
    });

    test('should set Strict-Transport-Security header', async () => {
      const response = await request(app)
        .get('/test/headers');

      expect(response.headers['strict-transport-security']).toBeDefined();
      expect(response.headers['strict-transport-security']).toContain('max-age=31536000');
      expect(response.headers['strict-transport-security']).toContain('includeSubDomains');
    });

    test('should set X-Content-Type-Options header', async () => {
      const response = await request(app)
        .get('/test/headers');

      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });

    test('should set X-Frame-Options header', async () => {
      const response = await request(app)
        .get('/test/headers');

      expect(response.headers['x-frame-options']).toBe('DENY');
    });

    test('should set X-XSS-Protection header', async () => {
      const response = await request(app)
        .get('/test/headers');

      expect(response.headers['x-xss-protection']).toBe('1; mode=block');
    });

    test('should set Content-Security-Policy header', async () => {
      const response = await request(app)
        .get('/test/headers');

      expect(response.headers['content-security-policy']).toBeDefined();
      expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    });
  });

  describe('Data Encryption', () => {
    test('should encrypt sensitive data', () => {
      const sensitiveData = 'base64encodedimagedata';
      
      const encrypted = encryptData(sensitiveData);
      
      expect(encrypted).toBeDefined();
      expect(encrypted).not.toBe(sensitiveData);
      expect(encrypted).toContain(':'); // IV separator
      expect(typeof encrypted).toBe('string');
    });

    test('should decrypt encrypted data correctly', () => {
      const originalData = 'base64encodedimagedata';
      
      const encrypted = encryptData(originalData);
      const decrypted = decryptData(encrypted);
      
      expect(decrypted).toBe(originalData);
    });

    test('should handle null data gracefully', () => {
      const encrypted = encryptData(null);
      expect(encrypted).toBeNull();
      
      const decrypted = decryptData(null);
      expect(decrypted).toBeNull();
    });

    test('should handle undefined data gracefully', () => {
      const encrypted = encryptData(undefined);
      expect(encrypted).toBeUndefined();
      
      const decrypted = decryptData(undefined);
      expect(decrypted).toBeUndefined();
    });

    test('should handle empty string', () => {
      const encrypted = encryptData('');
      expect(encrypted).toBe('');
      
      const decrypted = decryptData('');
      expect(decrypted).toBe('');
    });

    test('should produce different encrypted values for same input', () => {
      const data = 'test-data';
      
      const encrypted1 = encryptData(data);
      const encrypted2 = encryptData(data);
      
      // Different IVs should produce different encrypted values
      expect(encrypted1).not.toBe(encrypted2);
      
      // But both should decrypt to the same value
      expect(decryptData(encrypted1)).toBe(data);
      expect(decryptData(encrypted2)).toBe(data);
    });

    test('should handle legacy unencrypted data', () => {
      const legacyData = 'unencrypted-legacy-data';
      
      // Data without IV separator should be returned as-is
      const decrypted = decryptData(legacyData);
      expect(decrypted).toBe(legacyData);
    });

    test('should encrypt large data', () => {
      const largeData = 'x'.repeat(10000);
      
      const encrypted = encryptData(largeData);
      const decrypted = decryptData(encrypted);
      
      expect(decrypted).toBe(largeData);
    });
  });

  describe('Report Data Encryption', () => {
    test('should encrypt report photo data', async () => {
      const report = {
        photo: {
          imageData: 'base64encodedimagedata',
          format: 'image/jpeg',
          size: 2048
        },
        location: {
          coordinates: [-74.0060, 40.7128]
        }
      };

      const encryptedReport = await encryptReportData(report);
      
      expect(encryptedReport.photo.imageData).toBeDefined();
      expect(encryptedReport.photo.imageData).not.toBe(report.photo.imageData);
      expect(encryptedReport.photo.imageData).toContain(':'); // IV separator
      expect(encryptedReport.photo.format).toBe('image/jpeg');
      expect(encryptedReport.photo.size).toBe(2048);
    });

    test('should decrypt report photo data', async () => {
      const originalReport = {
        photo: {
          imageData: 'base64encodedimagedata',
          format: 'image/jpeg',
          size: 2048
        }
      };

      const encryptedReport = await encryptReportData(originalReport);
      const decryptedReport = await decryptReportData(encryptedReport);
      
      expect(decryptedReport.photo.imageData).toBe(originalReport.photo.imageData);
    });

    test('should handle report without photo data', async () => {
      const report = {
        location: {
          coordinates: [-74.0060, 40.7128]
        }
      };

      const encryptedReport = await encryptReportData(report);
      
      expect(encryptedReport).toBeDefined();
      expect(encryptedReport.location).toEqual(report.location);
    });

    test('should not mutate original report object', async () => {
      const originalReport = {
        photo: {
          imageData: 'base64encodedimagedata',
          format: 'image/jpeg'
        }
      };

      const originalImageData = originalReport.photo.imageData;
      await encryptReportData(originalReport);
      
      // Original should remain unchanged
      expect(originalReport.photo.imageData).toBe(originalImageData);
    });

    test('should throw error for null report', async () => {
      await expect(encryptReportData(null)).rejects.toThrow('Report is required');
    });

    test('should throw error for undefined report', async () => {
      await expect(encryptReportData(undefined)).rejects.toThrow('Report is required');
    });
  });
});

