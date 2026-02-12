const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');

describe('Unit Tests: Database Failure Handling', () => {
  let server;
  let authToken;
  let userId;

  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  beforeEach(async () => {
    // Clear collections before each test
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});

    // Create a test user and get auth token
    const userData = {
      name: 'Test User',
      email: 'test@example.com',
      phone: '1234567890',
      password: 'password123'
    };

    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send(userData);

    authToken = registerResponse.body.token;
    userId = registerResponse.body.user.id;
  });

  describe('Database Operation Failures', () => {
    test('should return 500 error when database save operation fails', async () => {
      // Mock the save method to throw an error
      const originalSave = MedicalProfile.prototype.save;
      MedicalProfile.prototype.save = jest.fn().mockRejectedValue(
        new Error('Database connection lost')
      );

      const profileData = {
        bloodType: 'A+',
        emergencyContacts: [
          {
            name: 'Jane Doe',
            phone: '9876543210',
            relationship: 'Spouse'
          }
        ]
      };

      const response = await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      // Verify error response
      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.body.error.message).toBe('An error occurred while creating the medical profile');
      
      // Verify error message does not expose internal details
      expect(response.body.error.message).not.toContain('Database connection lost');
      expect(response.body.error.message).not.toContain('stack');

      // Restore original save method
      MedicalProfile.prototype.save = originalSave;
    });

    test('should return 500 error when database findOne operation fails', async () => {
      // Mock the findOne method to throw an error
      const originalFindOne = MedicalProfile.findOne;
      MedicalProfile.findOne = jest.fn().mockRejectedValue(
        new Error('Database query timeout')
      );

      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', `Bearer ${authToken}`);

      // Verify error response
      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.body.error.message).toBe('An error occurred while fetching the medical profile');
      
      // Verify error message does not expose internal details
      expect(response.body.error.message).not.toContain('Database query timeout');
      expect(response.body.error.message).not.toContain('stack');

      // Restore original findOne method
      MedicalProfile.findOne = originalFindOne;
    });

    test('should return 500 error when user registration database operation fails', async () => {
      // Mock the save method to throw an error
      const originalSave = User.prototype.save;
      User.prototype.save = jest.fn().mockRejectedValue(
        new Error('Database write failed')
      );

      const userData = {
        name: 'New User',
        email: 'newuser@example.com',
        phone: '5555555555',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData);

      // Verify error response
      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.body.error.message).toBe('An error occurred during registration');
      
      // Verify error message does not expose internal details
      expect(response.body.error.message).not.toContain('Database write failed');
      expect(response.body.error.message).not.toContain('stack');

      // Restore original save method
      User.prototype.save = originalSave;
    });

    test('should return 500 error when profile update database operation fails', async () => {
      // First create a profile
      const profileData = {
        bloodType: 'A+',
        emergencyContacts: [
          {
            name: 'Jane Doe',
            phone: '9876543210',
            relationship: 'Spouse'
          }
        ]
      };

      await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      // Mock the findOne method to return a profile with a failing save method
      const originalFindOne = MedicalProfile.findOne;
      const mockProfile = {
        _id: 'mock-id',
        userId: userId,
        bloodType: 'A+',
        allergies: [],
        medications: [],
        conditions: [],
        emergencyContacts: [
          {
            name: 'Jane Doe',
            phone: '9876543210',
            relationship: 'Spouse'
          }
        ],
        save: jest.fn().mockRejectedValue(new Error('Database update failed'))
      };
      
      MedicalProfile.findOne = jest.fn().mockResolvedValue(mockProfile);

      const updatedData = {
        bloodType: 'B+'
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedData);

      // Verify error response
      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.body.error.message).toBe('An error occurred while updating the medical profile');
      
      // Verify error message does not expose internal details
      expect(response.body.error.message).not.toContain('Database update failed');
      expect(response.body.error.message).not.toContain('stack');

      // Restore original findOne method
      MedicalProfile.findOne = originalFindOne;
    });

    test('should return 500 error when login database query fails', async () => {
      // Mock the findOne method to throw an error
      const originalFindOne = User.findOne;
      User.findOne = jest.fn().mockRejectedValue(
        new Error('Database connection error')
      );

      const loginData = {
        email: 'test@example.com',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginData);

      // Verify error response
      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBeDefined();
      expect(response.body.error.code).toBe('INTERNAL_SERVER_ERROR');
      expect(response.body.error.message).toBe('An error occurred during login');
      
      // Verify error message does not expose internal details
      expect(response.body.error.message).not.toContain('Database connection error');
      expect(response.body.error.message).not.toContain('stack');

      // Restore original findOne method
      User.findOne = originalFindOne;
    });
  });
});

