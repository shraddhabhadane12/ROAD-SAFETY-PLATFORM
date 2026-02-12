const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');

describe('Unit Tests: User Authentication', () => {
  let server;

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
    // Clear users collection before each test
    await User.deleteMany({});
  });

  describe('POST /api/auth/register - Duplicate Email Rejection', () => {
    test('should return 409 error when registering with existing email', async () => {
      // First registration
      const userData = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '1234567890',
        password: 'password123'
      };

      const firstResponse = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(firstResponse.status).toBe(201);
      expect(firstResponse.body.success).toBe(true);

      // Attempt duplicate registration
      const duplicateResponse = await request(app)
        .post('/api/auth/register')
        .send(userData);

      expect(duplicateResponse.status).toBe(409);
      expect(duplicateResponse.body.success).toBe(false);
      expect(duplicateResponse.body.error.code).toBe('DUPLICATE_EMAIL');
      expect(duplicateResponse.body.error.message).toBe('Email already registered');
    });

    test('should reject duplicate email regardless of case', async () => {
      // First registration with lowercase email
      const userData1 = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '1234567890',
        password: 'password123'
      };

      await request(app)
        .post('/api/auth/register')
        .send(userData1);

      // Attempt registration with uppercase email
      const userData2 = {
        name: 'Jane Doe',
        email: 'JOHN@EXAMPLE.COM',
        phone: '9876543210',
        password: 'password456'
      };

      const response = await request(app)
        .post('/api/auth/register')
        .send(userData2);

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('DUPLICATE_EMAIL');
    });
  });
});

