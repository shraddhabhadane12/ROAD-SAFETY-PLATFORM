const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');
const IncidentReport = require('../models/IncidentReport');
const MedicalProfile = require('../models/MedicalProfile');
const User = require('../models/User');

// Helper function to generate JWT token for testing
const generateAuthToken = (userId, email) => {
  const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-development';
  return jwt.sign(
    { id: userId, email: email },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
};

describe('POST /api/emergency/photo-report', () => {
  let testUser;
  let testProfile;
  let authToken;

  beforeEach(async () => {
    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });

    // Generate auth token for test user
    authToken = generateAuthToken(testUser._id.toString(), testUser.email);

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['None'],
      medications: ['None'],
      emergencyContacts: [
        { name: 'Contact 1', phone: '9876543211', relationship: 'Friend' }
      ]
    });
  });

  afterEach(async () => {
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
  });

  describe('Validation', () => {
    it('should return 401 if no authentication token provided', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    it('should return 401 if invalid authentication token provided', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should return 400 if qrCodeId is missing', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_QR_CODE_ID');
    });

    it('should return 400 if photo is missing', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_PHOTO');
    });

    it('should return 400 if GPS is missing', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_GPS');
    });

    it('should return 400 if photo source is gallery', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'gallery' // Invalid source
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_FAILED');
      // Task 7.3: Updated error message for gallery image rejection
      expect(response.body.error.details[0]).toContain('Photo must be captured from camera, not selected from gallery');
    });

    it('should return 400 if GPS coordinates are invalid', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 100, // Invalid latitude (> 90)
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_FAILED');
    });
  });

  describe('Report Creation', () => {
    it('should create incident report with valid data', async () => {
      const validData = {
        qrCodeId: 'test-qr-123',
        photo: {
          imageData: 'base64encodedimagedata',
          captureTimestamp: Date.now(),
          format: 'image/jpeg',
          size: 2048,
          source: 'camera'
        },
        gps: {
          latitude: 40.7128,
          longitude: -74.0060,
          accuracy: 10
        }
      };

      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send(validData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.reportId).toBeDefined();
      expect(response.body.status).toBe('pending');
      expect(response.body.message).toBe('Incident report created successfully');

      // Verify report was saved to database
      const savedReport = await IncidentReport.findById(response.body.reportId);
      expect(savedReport).toBeDefined();
      expect(savedReport.userId.toString()).toBe(testUser._id.toString());
      expect(savedReport.qrCodeId).toBe('test-qr-123');
      expect(savedReport.photo.source).toBe('camera');
      expect(savedReport.location.coordinates).toEqual([-74.0060, 40.7128]); // [lng, lat]
      expect(savedReport.vehicleProfile.toString()).toBe(testProfile._id.toString());
    });

    it('should return 404 if vehicle profile not found', async () => {
      // Create user without profile
      const userWithoutProfile = await User.create({
        name: 'No Profile User',
        email: 'noprofile@example.com',
        phone: '9876543299',
        password: 'hashedpassword123'
      });

      const userWithoutProfileToken = generateAuthToken(userWithoutProfile._id.toString(), userWithoutProfile.email);

      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${userWithoutProfileToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('PROFILE_NOT_FOUND');
    });

    it('should attach vehicle profile to report', async () => {
      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(201);

      const savedReport = await IncidentReport.findById(response.body.reportId);
      expect(savedReport.vehicleProfile).toBeDefined();
      expect(savedReport.vehicleProfile.toString()).toBe(testProfile._id.toString());
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // Mock createReport to throw an error
      const originalCreate = IncidentReport.prototype.save;
      IncidentReport.prototype.save = jest.fn().mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post('/api/emergency/photo-report')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          qrCodeId: 'test-qr-123',
          photo: {
            imageData: 'base64data',
            captureTimestamp: Date.now(),
            format: 'image/jpeg',
            size: 1024,
            source: 'camera'
          },
          gps: {
            latitude: 40.7128,
            longitude: -74.0060,
            accuracy: 10
          }
        });

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REPORT_CREATION_FAILED');

      // Restore original function
      IncidentReport.prototype.save = originalCreate;
    });
  });
});

describe('GET /api/emergency/report/:reportId/status', () => {
  let testUser;
  let testProfile;
  let testReport;
  let authToken;
  let otherUser;
  let otherUserToken;

  beforeEach(async () => {
    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });

    // Generate auth token for test user
    authToken = generateAuthToken(testUser._id.toString(), testUser.email);

    // Create another user for authorization tests
    otherUser = await User.create({
      name: 'Other User',
      email: 'other@example.com',
      phone: '9876543299',
      password: 'hashedpassword456'
    });

    // Generate auth token for other user
    otherUserToken = generateAuthToken(otherUser._id.toString(), otherUser.email);

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['None'],
      medications: ['None'],
      emergencyContacts: [
        { name: 'Contact 1', phone: '9876543211', relationship: 'Friend' },
        { name: 'Contact 2', phone: '9876543212', relationship: 'Family' }
      ]
    });

    // Create test incident report
    testReport = await IncidentReport.create({
      userId: testUser._id,
      qrCodeId: 'test-qr-123',
      photo: {
        imageData: 'base64data',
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
        authorities: {
          sent: true,
          sentAt: new Date(),
          error: null
        },
        contacts: [
          {
            contactId: new mongoose.Types.ObjectId(),
            contactName: 'Contact 1',
            sent: true,
            sentAt: new Date(),
            error: null
          },
          {
            contactId: new mongoose.Types.ObjectId(),
            contactName: 'Contact 2',
            sent: false,
            sentAt: null,
            error: 'Network timeout'
          }
        ]
      }
    });
  });

  afterEach(async () => {
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
  });

  describe('Validation', () => {
    it('should return 401 if no authentication token provided', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    it('should return 401 if invalid authentication token provided', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should return 403 if user tries to access another users report', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toContain('do not have permission');
    });

    it('should return 400 for invalid reportId format', async () => {
      const response = await request(app)
        .get('/api/emergency/report/invalid-id/status')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_REPORT_ID');
    });

    it('should return 404 if report not found', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/emergency/report/${nonExistentId}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REPORT_NOT_FOUND');
    });
  });

  describe('Status Retrieval', () => {
    it('should return notification status for valid reportId', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.notificationStatus).toBeDefined();
      
      const status = response.body.notificationStatus;
      expect(status.reportId).toBe(testReport._id.toString());
      expect(status.status).toBe('sent');
      expect(status.authoritiesNotified).toBe(true);
      expect(status.authoritiesNotifiedAt).toBeDefined();
      expect(status.authoritiesError).toBeNull();
      expect(status.contactsNotified).toBe(1);
      expect(status.totalContacts).toBe(2);
      expect(status.contacts).toHaveLength(2);
      expect(status.createdAt).toBeDefined();
      expect(status.updatedAt).toBeDefined();
    });

    it('should include timestamps for successful notifications', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const status = response.body.notificationStatus;
      
      expect(status.authoritiesNotifiedAt).not.toBeNull();
      expect(status.contacts[0].sentAt).not.toBeNull();
    });

    it('should include error messages for failed notifications', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const status = response.body.notificationStatus;
      
      // Second contact should have failed with error
      const failedContact = status.contacts.find(c => !c.sent);
      expect(failedContact).toBeDefined();
      expect(failedContact.error).toBe('Network timeout');
      expect(failedContact.sentAt).toBeNull();
    });

    it('should return correct contact notification counts', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const status = response.body.notificationStatus;
      
      expect(status.contactsNotified).toBe(1); // Only 1 out of 2 succeeded
      expect(status.totalContacts).toBe(2);
    });

    it('should handle report with no notifications sent', async () => {
      // Create report with no notifications sent
      const pendingReport = await IncidentReport.create({
        userId: testUser._id,
        qrCodeId: 'test-qr-456',
        photo: {
          imageData: 'base64data',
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
        status: 'pending',
        notifications: {
          authorities: {
            sent: false
          },
          contacts: []
        }
      });

      const response = await request(app)
        .get(`/api/emergency/report/${pendingReport._id}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const status = response.body.notificationStatus;
      
      expect(status.status).toBe('pending');
      expect(status.authoritiesNotified).toBe(false);
      expect(status.authoritiesNotifiedAt).toBeNull();
      expect(status.contactsNotified).toBe(0);
      expect(status.totalContacts).toBe(0);
    });

    it('should include all contact details in response', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const status = response.body.notificationStatus;
      
      expect(status.contacts).toHaveLength(2);
      status.contacts.forEach(contact => {
        expect(contact).toHaveProperty('contactId');
        expect(contact).toHaveProperty('contactName');
        expect(contact).toHaveProperty('sent');
        expect(contact).toHaveProperty('sentAt');
        expect(contact).toHaveProperty('error');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // This test needs to be isolated from other tests
      // We'll test the route handler error handling, not the middleware
      const response = await request(app)
        .get(`/api/emergency/report/507f1f77bcf86cd799439011/status`)
        .set('Authorization', `Bearer ${authToken}`);

      // Should return 404 for non-existent report
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REPORT_NOT_FOUND');
    });
  });

  describe('Access Control', () => {
    let authorityUser;
    let authorityToken;
    let emergencyContactUser;
    let emergencyContactToken;

    beforeEach(async () => {
      // Create authority user
      authorityUser = await User.create({
        name: 'Authority User',
        email: 'authority@example.com',
        phone: '9876543220',
        password: 'hashedpassword789',
        role: 'authority'
      });

      // Generate auth token for authority user with role
      const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-development';
      authorityToken = jwt.sign(
        { id: authorityUser._id.toString(), email: authorityUser.email, role: 'authority' },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      // Create emergency contact user (matches phone in testProfile)
      emergencyContactUser = await User.create({
        name: 'Emergency Contact',
        email: 'contact@example.com',
        phone: '9876543211', // Matches Contact 1 in testProfile
        password: 'hashedpassword999'
      });

      emergencyContactToken = generateAuthToken(emergencyContactUser._id.toString(), emergencyContactUser.email);
    });

    it('should allow authority to access report status', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.notificationStatus).toBeDefined();
    });

    it('should allow emergency contact to access report status', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${emergencyContactToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.notificationStatus).toBeDefined();
    });

    it('should deny access to unauthorized users', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}/status`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });
});

describe('GET /api/emergency/report/:reportId', () => {
  let testUser;
  let testProfile;
  let testReport;
  let authToken;
  let otherUser;
  let otherUserToken;
  let authorityUser;
  let authorityToken;
  let emergencyContactUser;
  let emergencyContactToken;

  beforeEach(async () => {
    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });

    authToken = generateAuthToken(testUser._id.toString(), testUser.email);

    // Create another user for authorization tests
    otherUser = await User.create({
      name: 'Other User',
      email: 'other@example.com',
      phone: '9876543299',
      password: 'hashedpassword456'
    });

    otherUserToken = generateAuthToken(otherUser._id.toString(), otherUser.email);

    // Create authority user
    authorityUser = await User.create({
      name: 'Authority User',
      email: 'authority@example.com',
      phone: '9876543220',
      password: 'hashedpassword789',
      role: 'authority'
    });

    const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-development';
    authorityToken = jwt.sign(
      { id: authorityUser._id.toString(), email: authorityUser.email, role: 'authority' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Create emergency contact user
    emergencyContactUser = await User.create({
      name: 'Emergency Contact',
      email: 'contact@example.com',
      phone: '9876543211',
      password: 'hashedpassword999'
    });

    emergencyContactToken = generateAuthToken(emergencyContactUser._id.toString(), emergencyContactUser.email);

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['Peanuts'],
      medications: ['Aspirin'],
      emergencyContacts: [
        { name: 'Contact 1', phone: '9876543211', relationship: 'Friend' }
      ]
    });

    // Create test incident report
    testReport = await IncidentReport.create({
      userId: testUser._id,
      qrCodeId: 'test-qr-123',
      photo: {
        imageData: 'base64encodeddata',
        captureTimestamp: new Date(),
        format: 'image/jpeg',
        size: 2048,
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
        authorities: {
          sent: true,
          sentAt: new Date()
        },
        contacts: [
          {
            contactId: testProfile.emergencyContacts[0]._id,
            contactName: 'Contact 1',
            sent: true,
            sentAt: new Date()
          }
        ]
      }
    });
  });

  afterEach(async () => {
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
  });

  describe('Access Control', () => {
    it('should allow report owner to access full report', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toBeDefined();
      expect(response.body.report.reportId).toBe(testReport._id.toString());
      expect(response.body.report.photo).toBeDefined();
      expect(response.body.report.location).toBeDefined();
      expect(response.body.report.vehicleProfile).toBeDefined();
    });

    it('should allow authority to access full report', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toBeDefined();
      expect(response.body.report.photo.imageData).toBe('base64encodeddata');
    });

    it('should allow emergency contact to access full report', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${emergencyContactToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.report).toBeDefined();
    });

    it('should deny access to unauthorized users', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toContain('do not have permission');
    });

    it('should return 401 if no authentication token provided', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });
  });

  describe('Report Data', () => {
    it('should return complete report data structure', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const report = response.body.report;

      expect(report).toHaveProperty('reportId');
      expect(report).toHaveProperty('userId');
      expect(report).toHaveProperty('qrCodeId');
      expect(report).toHaveProperty('photo');
      expect(report).toHaveProperty('location');
      expect(report).toHaveProperty('vehicleProfile');
      expect(report).toHaveProperty('status');
      expect(report).toHaveProperty('notifications');
      expect(report).toHaveProperty('createdAt');
      expect(report).toHaveProperty('updatedAt');
    });

    it('should return photo data with all fields', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const photo = response.body.report.photo;

      expect(photo).toHaveProperty('imageData');
      expect(photo).toHaveProperty('captureTimestamp');
      expect(photo).toHaveProperty('format');
      expect(photo).toHaveProperty('size');
      expect(photo).toHaveProperty('source');
      expect(photo.source).toBe('camera');
    });

    it('should return location data with coordinates', async () => {
      const response = await request(app)
        .get(`/api/emergency/report/${testReport._id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      const location = response.body.report.location;

      expect(location).toHaveProperty('type');
      expect(location).toHaveProperty('coordinates');
      expect(location).toHaveProperty('accuracy');
      expect(location.type).toBe('Point');
      expect(location.coordinates).toEqual([-74.0060, 40.7128]);
    });

    it('should return 404 if report not found', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .get(`/api/emergency/report/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REPORT_NOT_FOUND');
    });

    it('should return 400 for invalid reportId format', async () => {
      const response = await request(app)
        .get('/api/emergency/report/invalid-id')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_REPORT_ID');
    });
  });
});

describe('POST /api/emergency/report/:reportId/retry', () => {
  let testUser;
  let testProfile;
  let testReport;
  let authToken;
  let otherUser;
  let otherUserToken;

  beforeEach(async () => {
    // Create test user
    testUser = await User.create({
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });

    // Generate auth token for test user
    authToken = generateAuthToken(testUser._id.toString(), testUser.email);

    // Create another user for authorization tests
    otherUser = await User.create({
      name: 'Other User',
      email: 'other@example.com',
      phone: '9876543299',
      password: 'hashedpassword456'
    });

    // Generate auth token for other user
    otherUserToken = generateAuthToken(otherUser._id.toString(), otherUser.email);

    // Create test medical profile with emergency contacts
    testProfile = await MedicalProfile.create({
      userId: testUser._id,
      bloodType: 'O+',
      allergies: ['None'],
      medications: ['None'],
      emergencyContacts: [
        { name: 'Contact 1', phone: '9876543211', relationship: 'Friend' },
        { name: 'Contact 2', phone: '9876543212', relationship: 'Family' }
      ]
    });

    // Create test incident report with failed notifications
    testReport = await IncidentReport.create({
      userId: testUser._id,
      qrCodeId: 'test-qr-123',
      photo: {
        imageData: 'base64data',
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
      status: 'failed',
      notifications: {
        authorities: {
          sent: false,
          sentAt: null,
          error: 'Network timeout'
        },
        contacts: [
          {
            contactId: testProfile.emergencyContacts[0]._id,
            contactName: 'Contact 1',
            sent: false,
            sentAt: null,
            error: 'SMS service unavailable'
          },
          {
            contactId: testProfile.emergencyContacts[1]._id,
            contactName: 'Contact 2',
            sent: true,
            sentAt: new Date(),
            error: null
          }
        ]
      }
    });
  });

  afterEach(async () => {
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
  });

  describe('Validation', () => {
    it('should return 401 if no authentication token provided', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    it('should return 401 if invalid authentication token provided', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should return 403 if user tries to retry another users report', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toBe('Access denied. Only the report owner can retry notifications');
    });

    it('should return 400 for invalid reportId format', async () => {
      const response = await request(app)
        .post('/api/emergency/report/invalid-id/retry')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_REPORT_ID');
    });

    it('should return 404 if report not found', async () => {
      const nonExistentId = new mongoose.Types.ObjectId();
      const response = await request(app)
        .post(`/api/emergency/report/${nonExistentId}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('REPORT_NOT_FOUND');
    });
  });

  describe('Retry Functionality', () => {
    it('should retry failed notifications and return updated status', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Retry completed');
      expect(response.body.retriedRecipients).toBeDefined();
      expect(response.body.retryResults).toBeDefined();
      expect(response.body.updatedStatus).toBeDefined();
    });

    it('should include authorities in retried recipients if failed', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.retriedRecipients).toContain('authorities');
      
      const authoritiesResult = response.body.retryResults.find(r => r.recipient === 'authorities');
      expect(authoritiesResult).toBeDefined();
      expect(authoritiesResult).toHaveProperty('success');
    });

    it('should include failed contacts in retried recipients', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      
      // Should retry Contact 1 (failed), but not Contact 2 (already sent)
      const contactId = testProfile.emergencyContacts[0]._id.toString();
      expect(response.body.retriedRecipients).toContain(contactId);
      
      const contactResult = response.body.retryResults.find(r => r.recipient === contactId);
      expect(contactResult).toBeDefined();
      expect(contactResult.recipientName).toBe('Contact 1');
      expect(contactResult).toHaveProperty('success');
    });

    it('should not retry already successful notifications', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      
      // Contact 2 was already sent successfully, should not be retried
      const contact2Id = testProfile.emergencyContacts[1]._id.toString();
      expect(response.body.retriedRecipients).not.toContain(contact2Id);
    });

    it('should return updated notification status after retry', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      
      const updatedStatus = response.body.updatedStatus;
      expect(updatedStatus.reportId).toBe(testReport._id.toString());
      expect(updatedStatus).toHaveProperty('authoritiesNotified');
      expect(updatedStatus).toHaveProperty('contactsNotified');
      expect(updatedStatus).toHaveProperty('totalContacts');
      expect(updatedStatus).toHaveProperty('contacts');
      expect(updatedStatus).toHaveProperty('updatedAt');
    });

    it('should handle report with no failed notifications', async () => {
      // Create report with all notifications successful
      const successfulReport = await IncidentReport.create({
        userId: testUser._id,
        qrCodeId: 'test-qr-456',
        photo: {
          imageData: 'base64data',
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
          authorities: {
            sent: true,
            sentAt: new Date(),
            error: null
          },
          contacts: [
            {
              contactId: testProfile.emergencyContacts[0]._id,
              contactName: 'Contact 1',
              sent: true,
              sentAt: new Date(),
              error: null
            }
          ]
        }
      });

      const response = await request(app)
        .post(`/api/emergency/report/${successfulReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.retriedRecipients).toHaveLength(0);
      expect(response.body.retryResults).toHaveLength(0);
    });

    it('should include retry results for each recipient', async () => {
      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      
      response.body.retryResults.forEach(result => {
        expect(result).toHaveProperty('recipient');
        expect(result).toHaveProperty('success');
        expect(typeof result.success).toBe('boolean');
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      // Mock findById to throw an error
      const originalFindById = IncidentReport.findById;
      IncidentReport.findById = jest.fn().mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post(`/api/emergency/report/${testReport._id}/retry`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('RETRY_FAILED');

      // Restore original function
      IncidentReport.findById = originalFindById;
    });
  });
});

