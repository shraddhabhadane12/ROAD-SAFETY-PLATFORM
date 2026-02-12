const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');

describe('Unit Tests: Medical Profile Creation', () => {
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

  describe('POST /api/profile/create - Profile Creation', () => {
    test('should create medical profile with valid data', async () => {
      const profileData = {
        bloodType: 'A+',
        allergies: ['Peanuts', 'Penicillin'],
        medications: ['Aspirin'],
        conditions: ['Diabetes'],
        emergencyContacts: [
          {
            name: 'Jane Doe',
            phone: '9876543210',
            relationship: 'Spouse'
          },
          {
            name: 'John Smith',
            phone: '5555555555',
            relationship: 'Brother'
          }
        ]
      };

      const response = await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.profile).toBeDefined();
      expect(response.body.profile.bloodType).toBe('A+');
      expect(response.body.profile.allergies).toEqual(['Peanuts', 'Penicillin']);
      expect(response.body.profile.medications).toEqual(['Aspirin']);
      expect(response.body.profile.conditions).toEqual(['Diabetes']);
      expect(response.body.profile.emergencyContacts).toHaveLength(2);
      expect(response.body.profile.emergencyContacts[0].name).toBe('Jane Doe');
    });

    test('should reject profile creation without JWT token', async () => {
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
        .send(profileData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    test('should reject profile with invalid blood type', async () => {
      const profileData = {
        bloodType: 'Z+',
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

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_BLOOD_TYPE');
    });

    test('should reject profile without emergency contacts', async () => {
      const profileData = {
        bloodType: 'A+',
        allergies: ['Peanuts']
      };

      const response = await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    test('should reject profile with empty emergency contacts array', async () => {
      const profileData = {
        bloodType: 'A+',
        emergencyContacts: []
      };

      const response = await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_EMERGENCY_CONTACTS');
    });

    test('should reject profile with invalid phone format in emergency contact', async () => {
      const profileData = {
        bloodType: 'A+',
        emergencyContacts: [
          {
            name: 'Jane Doe',
            phone: '123',
            relationship: 'Spouse'
          }
        ]
      };

      const response = await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_EMERGENCY_CONTACTS');
    });

    test('should reject profile with more than 5 emergency contacts', async () => {
      const profileData = {
        bloodType: 'A+',
        emergencyContacts: [
          { name: 'Contact 1', phone: '1111111111', relationship: 'Friend' },
          { name: 'Contact 2', phone: '2222222222', relationship: 'Friend' },
          { name: 'Contact 3', phone: '3333333333', relationship: 'Friend' },
          { name: 'Contact 4', phone: '4444444444', relationship: 'Friend' },
          { name: 'Contact 5', phone: '5555555555', relationship: 'Friend' },
          { name: 'Contact 6', phone: '6666666666', relationship: 'Friend' }
        ]
      };

      const response = await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_EMERGENCY_CONTACTS');
    });
  });

  describe('PATCH /api/profile/update - Profile Update', () => {
    let existingProfile;

    beforeEach(async () => {
      // Create an existing profile for update tests
      const profileData = {
        bloodType: 'A+',
        allergies: ['Peanuts'],
        medications: ['Aspirin'],
        conditions: ['Diabetes'],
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

      existingProfile = response.body.profile;
    });

    test('should update medical profile with valid data', async () => {
      const updatedData = {
        bloodType: 'B+',
        allergies: ['Shellfish', 'Peanuts'],
        medications: ['Insulin'],
        conditions: ['Diabetes', 'Hypertension'],
        emergencyContacts: [
          {
            name: 'John Smith',
            phone: '5555555555',
            relationship: 'Brother'
          },
          {
            name: 'Jane Doe',
            phone: '9876543210',
            relationship: 'Spouse'
          }
        ]
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedData);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.profile).toBeDefined();
      expect(response.body.profile.bloodType).toBe('B+');
      expect(response.body.profile.allergies).toEqual(['Shellfish', 'Peanuts']);
      expect(response.body.profile.medications).toEqual(['Insulin']);
      expect(response.body.profile.conditions).toEqual(['Diabetes', 'Hypertension']);
      expect(response.body.profile.emergencyContacts).toHaveLength(2);
      expect(response.body.profile.emergencyContacts[0].name).toBe('John Smith');
    });

    test('should update only specified fields', async () => {
      const partialUpdate = {
        allergies: ['Shellfish', 'Dust']
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send(partialUpdate);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.profile.bloodType).toBe('A+'); // Unchanged
      expect(response.body.profile.allergies).toEqual(['Shellfish', 'Dust']); // Updated
      expect(response.body.profile.medications).toEqual(['Aspirin']); // Unchanged
    });

    test('should reject update without JWT token', async () => {
      const updatedData = {
        bloodType: 'B+'
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .send(updatedData);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    test('should reject update with invalid blood type', async () => {
      const updatedData = {
        bloodType: 'Invalid'
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_BLOOD_TYPE');
    });

    test('should reject update when profile does not exist', async () => {
      // Create a new user without a profile
      const newUserData = {
        name: 'New User',
        email: 'newuser@example.com',
        phone: '1111111111',
        password: 'password123'
      };

      const registerResponse = await request(app)
        .post('/api/auth/register')
        .send(newUserData);

      const newAuthToken = registerResponse.body.token;

      const updatedData = {
        bloodType: 'B+'
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .set('Authorization', `Bearer ${newAuthToken}`)
        .send(updatedData);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('PROFILE_NOT_FOUND');
    });

    test('should reject update with invalid emergency contacts', async () => {
      const updatedData = {
        emergencyContacts: [
          {
            name: 'Invalid Contact',
            phone: '123', // Invalid phone
            relationship: 'Friend'
          }
        ]
      };

      const response = await request(app)
        .patch('/api/profile/update')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updatedData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_EMERGENCY_CONTACTS');
    });
  });

  describe('GET /api/profile - Profile Retrieval', () => {
    test('should retrieve existing medical profile', async () => {
      // Create a profile first
      const profileData = {
        bloodType: 'O+',
        allergies: ['Dust'],
        medications: ['Vitamin D'],
        conditions: ['Asthma'],
        emergencyContacts: [
          {
            name: 'Emergency Contact',
            phone: '1234567890',
            relationship: 'Parent'
          }
        ]
      };

      await request(app)
        .post('/api/profile/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send(profileData);

      // Retrieve the profile
      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.profile).toBeDefined();
      expect(response.body.profile.bloodType).toBe('O+');
      expect(response.body.profile.allergies).toEqual(['Dust']);
      expect(response.body.profile.medications).toEqual(['Vitamin D']);
      expect(response.body.profile.conditions).toEqual(['Asthma']);
      expect(response.body.profile.emergencyContacts).toHaveLength(1);
      expect(response.body.profile.emergencyContacts[0].name).toBe('Emergency Contact');
    });

    test('should return 404 when profile does not exist', async () => {
      const response = await request(app)
        .get('/api/profile')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('PROFILE_NOT_FOUND');
    });

    test('should reject retrieval without JWT token', async () => {
      const response = await request(app)
        .get('/api/profile');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });
  });
});

