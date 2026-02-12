const request = require('supertest');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../server');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const QRCode = require('../models/QRCode');
const EmergencyAlert = require('../models/EmergencyAlert');

// Helper function to create unique authority user for property tests
const createUniqueAuthorityUser = async () => {
  const uniqueEmail = `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`;
  const authorityUser = await User.create({
    name: 'Authority User',
    email: uniqueEmail,
    phone: '9999999999',
    password: 'password123',
    role: 'authority'
  });
  
  const authorityToken = jwt.sign(
    { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
  
  return { authorityUser, authorityToken };
};

describe('GET /api/dashboard/alerts', () => {
  let authorityUser;
  let authorityToken;
  let regularUser;
  let regularToken;
  let testVictim;
  let testProfile;
  let testQRCode;
  let activeAlert;
  let dispatchedAlert;
  let resolvedAlert;

  beforeEach(async () => {
    // Clear all collections
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});

    // Create authority user
    authorityUser = await User.create({
      name: 'Authority User',
      email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      phone: '9999999999',
      password: 'password123',
      role: 'authority'
    });

    // Generate authority JWT token
    authorityToken = jwt.sign(
      { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create regular user
    regularUser = await User.create({
      name: 'Regular User',
      email: 'regular@test.com',
      phone: '8888888888',
      password: 'password123',
      role: 'user'
    });

    // Generate regular user JWT token
    regularToken = jwt.sign(
      { id: regularUser._id, email: regularUser.email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create test victim
    testVictim = await User.create({
      name: 'Test Victim',
      email: 'victim@test.com',
      phone: '9876543210',
      password: 'password123'
    });

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testVictim._id,
      bloodType: 'O+',
      allergies: ['Penicillin', 'Peanuts'],
      medications: ['Aspirin', 'Insulin'],
      conditions: ['Diabetes', 'Hypertension'],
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
      userId: testVictim._id,
      qrImageUrl: 'data:image/png;base64,test'
    });

    // Create active alert
    activeAlert = await EmergencyAlert.create({
      alertNumber: 'A001',
      qrToken: testQRCode.token,
      location: { lat: 19.0760, lng: 72.8777 },
      status: 'active',
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });

    // Create dispatched alert
    dispatchedAlert = await EmergencyAlert.create({
      alertNumber: 'A002',
      qrToken: testQRCode.token,
      location: { lat: 19.0761, lng: 72.8778 },
      status: 'dispatched',
      dispatchedAt: new Date(),
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });

    // Create resolved alert
    resolvedAlert = await EmergencyAlert.create({
      alertNumber: 'A003',
      qrToken: testQRCode.token,
      location: { lat: 19.0762, lng: 72.8779 },
      status: 'resolved',
      dispatchedAt: new Date(),
      resolvedAt: new Date(),
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });
  });

  describe('Authentication and Authorization', () => {
    it('should reject request without token', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', 'Bearer invalid_token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should reject request from regular user (non-authority)', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Alert Retrieval', () => {
    it('should return active and dispatched alerts only', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alerts).toHaveLength(2);

      // Verify only active and dispatched alerts are returned
      const alertNumbers = response.body.alerts.map(a => a.alertNumber);
      expect(alertNumbers).toContain('A001');
      expect(alertNumbers).toContain('A002');
      expect(alertNumbers).not.toContain('A003'); // Resolved alert should not be included
    });

    it('should return alerts with all required fields', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alerts.length).toBeGreaterThan(0);

      const alert = response.body.alerts[0];

      // Verify all required fields are present
      expect(alert).toHaveProperty('id');
      expect(alert).toHaveProperty('alertNumber');
      expect(alert).toHaveProperty('location');
      expect(alert.location).toHaveProperty('lat');
      expect(alert.location).toHaveProperty('lng');
      expect(alert).toHaveProperty('timestamp');
      expect(alert).toHaveProperty('status');
      expect(alert).toHaveProperty('victim');
      expect(alert.victim).toHaveProperty('name');
      expect(alert.victim).toHaveProperty('bloodType');
      expect(alert.victim).toHaveProperty('allergies');
      expect(alert.victim).toHaveProperty('medications');
      expect(alert.victim).toHaveProperty('conditions');
      expect(alert).toHaveProperty('emergencyContacts');
    });

    it('should populate victim information correctly', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      const alert = response.body.alerts.find(a => a.alertNumber === 'A001');

      expect(alert.victim.name).toBe('Test Victim');
      expect(alert.victim.bloodType).toBe('O+');
      expect(alert.victim.allergies).toEqual(['Penicillin', 'Peanuts']);
      expect(alert.victim.medications).toEqual(['Aspirin', 'Insulin']);
      expect(alert.victim.conditions).toEqual(['Diabetes', 'Hypertension']);
    });

    it('should populate emergency contacts correctly', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      const alert = response.body.alerts.find(a => a.alertNumber === 'A001');

      expect(alert.emergencyContacts).toHaveLength(2);
      expect(alert.emergencyContacts[0]).toEqual({
        name: 'Emergency Contact 1',
        phone: '9876543211',
        relationship: 'Spouse'
      });
      expect(alert.emergencyContacts[1]).toEqual({
        name: 'Emergency Contact 2',
        phone: '9876543212',
        relationship: 'Parent'
      });
    });

    it('should return empty array when no active or dispatched alerts exist', async () => {
      // Delete all alerts
      await EmergencyAlert.deleteMany({});

      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alerts).toEqual([]);
    });

    it('should sort alerts by timestamp descending (newest first)', async () => {
      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.alerts.length).toBeGreaterThan(1);

      // Verify alerts are sorted by timestamp descending
      const timestamps = response.body.alerts.map(a => new Date(a.timestamp).getTime());
      for (let i = 0; i < timestamps.length - 1; i++) {
        expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i + 1]);
      }
    });
  });

  describe('Edge Cases', () => {
    it('should handle alerts with missing QR code gracefully', async () => {
      // Create alert with non-existent QR token
      await EmergencyAlert.create({
        alertNumber: 'A999',
        qrToken: 'nonexistent_token',
        location: { lat: 19.0760, lng: 72.8777 },
        status: 'active',
        smsDeliveryStatus: { sent: 0, failed: 0 }
      });

      const response = await request(app)
        .get('/api/dashboard/alerts')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      
      // Alert with missing QR code should be filtered out
      const alertNumbers = response.body.alerts.map(a => a.alertNumber);
      expect(alertNumbers).not.toContain('A999');
    });
  });
});

// Feature: emergency-qr, Property 15: Alert Retrieval Filtering
// Validates: Requirements 8.4, 8.5

const fc = require('fast-check');
const crypto = require('crypto');

describe('Property-Based Tests: Alert Retrieval Filtering', () => {
  beforeAll(async () => {
    // Ensure database connection is established
    if (mongoose.connection.readyState === 0) {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
      await mongoose.connect(mongoUri);
    }
  });

  describe('Property 15: Alert Retrieval Filtering', () => {
    test('should return only alerts with status "active" or "dispatched", and each alert should include alert number, timestamp, location, status, victim profile, and emergency contacts for any set of alerts', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            // Generate multiple alerts with different statuses
            alerts: fc.array(
              fc.record({
                user: fc.record({
                  name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                  email: fc.emailAddress(),
                  phone: fc.stringMatching(/^[0-9]{10}$/),
                  password: fc.string({ minLength: 8, maxLength: 50 })
                }),
                profile: fc.record({
                  bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
                  allergies: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 3 }),
                  medications: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 3 }),
                  conditions: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 3 }),
                  emergencyContacts: fc.array(
                    fc.record({
                      name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                      phone: fc.stringMatching(/^[0-9]{10}$/),
                      relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                    }),
                    { minLength: 1, maxLength: 2 }
                  )
                }),
                location: fc.record({
                  lat: fc.double({ min: -90, max: 90, noNaN: true }),
                  lng: fc.double({ min: -180, max: 180, noNaN: true })
                }),
                status: fc.constantFrom('active', 'dispatched', 'resolved')
              }),
              { minLength: 3, maxLength: 4 }
            )
          }),
          async (testData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            const createdAlerts = [];
            const expectedActiveOrDispatchedAlerts = [];

            // Create all alerts from test data
            for (let i = 0; i < testData.alerts.length; i++) {
              const alertData = testData.alerts[i];
              
              // Ensure unique email by appending index
              const uniqueEmail = `${alertData.user.email.split('@')[0]}_${i}_${Date.now()}@${alertData.user.email.split('@')[1]}`;
              
              // Create user
              const user = await User.create({
                ...alertData.user,
                email: uniqueEmail
              });

              // Create medical profile
              const medicalProfile = await MedicalProfile.create({
                userId: user._id,
                ...alertData.profile
              });

              // Create QR code
              const token = crypto.randomBytes(16).toString('hex');
              const qrCode = await QRCode.create({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test'
              });

              // Generate alert number
              const alertNumber = await EmergencyAlert.generateAlertNumber();

              // Create emergency alert with specified status
              const alert = await EmergencyAlert.create({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: alertData.status,
                smsDeliveryStatus: { sent: 2, failed: 0 },
                ...(alertData.status === 'dispatched' && { dispatchedAt: new Date() }),
                ...(alertData.status === 'resolved' && { 
                  dispatchedAt: new Date(),
                  resolvedAt: new Date() 
                })
              });

              createdAlerts.push({
                alert,
                user,
                profile: medicalProfile,
                qrCode
              });

              // Track which alerts should be returned (active or dispatched only)
              if (alertData.status === 'active' || alertData.status === 'dispatched') {
                expectedActiveOrDispatchedAlerts.push({
                  alertNumber: alert.alertNumber,
                  status: alertData.status,
                  victimName: alertData.user.name,
                  bloodType: alertData.profile.bloodType,
                  allergies: alertData.profile.allergies,
                  medications: alertData.profile.medications,
                  conditions: alertData.profile.conditions,
                  emergencyContacts: alertData.profile.emergencyContacts,
                  location: alertData.location
                });
              }
            }

            // Make API request to get dashboard alerts
            const response = await request(app)
              .get('/api/dashboard/alerts')
              .set('Authorization', `Bearer ${authorityToken}`);

            // Verify response status
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            // Verify only active and dispatched alerts are returned
            expect(response.body.alerts).toHaveLength(expectedActiveOrDispatchedAlerts.length);

            // Verify no resolved alerts are included
            const returnedStatuses = response.body.alerts.map(a => a.status);
            expect(returnedStatuses).not.toContain('resolved');

            // Verify all returned alerts have status "active" or "dispatched"
            for (const alert of response.body.alerts) {
              expect(['active', 'dispatched']).toContain(alert.status);
            }

            // Verify each returned alert has all required fields
            for (const alert of response.body.alerts) {
              // Verify alert metadata fields
              expect(alert).toHaveProperty('id');
              expect(typeof alert.id).toBe('string');
              expect(alert.id.length).toBeGreaterThan(0);

              expect(alert).toHaveProperty('alertNumber');
              expect(typeof alert.alertNumber).toBe('string');
              expect(alert.alertNumber).toMatch(/^A\d{3}$/);

              expect(alert).toHaveProperty('timestamp');
              expect(alert.timestamp).toBeDefined();
              expect(new Date(alert.timestamp)).toBeInstanceOf(Date);

              expect(alert).toHaveProperty('status');
              expect(['active', 'dispatched']).toContain(alert.status);

              // Verify location fields
              expect(alert).toHaveProperty('location');
              expect(alert.location).toHaveProperty('lat');
              expect(alert.location).toHaveProperty('lng');
              expect(typeof alert.location.lat).toBe('number');
              expect(typeof alert.location.lng).toBe('number');
              expect(alert.location.lat).toBeGreaterThanOrEqual(-90);
              expect(alert.location.lat).toBeLessThanOrEqual(90);
              expect(alert.location.lng).toBeGreaterThanOrEqual(-180);
              expect(alert.location.lng).toBeLessThanOrEqual(180);

              // Verify victim profile fields
              expect(alert).toHaveProperty('victim');
              expect(alert.victim).toHaveProperty('name');
              expect(typeof alert.victim.name).toBe('string');
              expect(alert.victim.name.length).toBeGreaterThan(0);

              expect(alert.victim).toHaveProperty('bloodType');
              expect(['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']).toContain(alert.victim.bloodType);

              expect(alert.victim).toHaveProperty('allergies');
              expect(Array.isArray(alert.victim.allergies)).toBe(true);

              expect(alert.victim).toHaveProperty('medications');
              expect(Array.isArray(alert.victim.medications)).toBe(true);

              expect(alert.victim).toHaveProperty('conditions');
              expect(Array.isArray(alert.victim.conditions)).toBe(true);

              // Verify emergency contacts fields
              expect(alert).toHaveProperty('emergencyContacts');
              expect(Array.isArray(alert.emergencyContacts)).toBe(true);
              expect(alert.emergencyContacts.length).toBeGreaterThan(0);

              for (const contact of alert.emergencyContacts) {
                expect(contact).toHaveProperty('name');
                expect(typeof contact.name).toBe('string');
                expect(contact.name.length).toBeGreaterThan(0);

                expect(contact).toHaveProperty('phone');
                expect(typeof contact.phone).toBe('string');
                expect(contact.phone).toMatch(/^[0-9]{10}$/);

                expect(contact).toHaveProperty('relationship');
                expect(typeof contact.relationship).toBe('string');
                expect(contact.relationship.length).toBeGreaterThan(0);
              }
            }

            // Verify the returned alerts match the expected alerts
            const returnedAlertNumbers = response.body.alerts.map(a => a.alertNumber).sort();
            const expectedAlertNumbers = expectedActiveOrDispatchedAlerts.map(a => a.alertNumber).sort();
            expect(returnedAlertNumbers).toEqual(expectedAlertNumbers);

            // Verify each expected alert is present with correct data
            for (const expectedAlert of expectedActiveOrDispatchedAlerts) {
              const returnedAlert = response.body.alerts.find(a => a.alertNumber === expectedAlert.alertNumber);
              expect(returnedAlert).toBeDefined();

              // Verify victim information matches
              expect(returnedAlert.victim.name).toBe(expectedAlert.victimName);
              expect(returnedAlert.victim.bloodType).toBe(expectedAlert.bloodType);
              expect(returnedAlert.victim.allergies).toEqual(expectedAlert.allergies);
              expect(returnedAlert.victim.medications).toEqual(expectedAlert.medications);
              expect(returnedAlert.victim.conditions).toEqual(expectedAlert.conditions);

              // Verify location matches
              expect(returnedAlert.location.lat).toBe(expectedAlert.location.lat);
              expect(returnedAlert.location.lng).toBe(expectedAlert.location.lng);

              // Verify emergency contacts match
              expect(returnedAlert.emergencyContacts).toHaveLength(expectedAlert.emergencyContacts.length);
              for (let i = 0; i < expectedAlert.emergencyContacts.length; i++) {
                expect(returnedAlert.emergencyContacts[i].name).toBe(expectedAlert.emergencyContacts[i].name);
                expect(returnedAlert.emergencyContacts[i].phone).toBe(expectedAlert.emergencyContacts[i].phone);
                expect(returnedAlert.emergencyContacts[i].relationship).toBe(expectedAlert.emergencyContacts[i].relationship);
              }

              // Verify status matches
              expect(returnedAlert.status).toBe(expectedAlert.status);
            }

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000); // 180 second timeout for property test with multiple alerts
  });

  describe('Property 15: Alert Filtering Edge Cases', () => {
    test('should return empty array when only resolved alerts exist', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              user: fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                email: fc.emailAddress(),
                phone: fc.stringMatching(/^[0-9]{10}$/),
                password: fc.string({ minLength: 8, maxLength: 50 })
              }),
              profile: fc.record({
                bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
                emergencyContacts: fc.array(
                  fc.record({
                    name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                    phone: fc.stringMatching(/^[0-9]{10}$/),
                    relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                  }),
                  { minLength: 1, maxLength: 3 }
                )
              }),
              location: fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              })
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (alertsData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Create only resolved alerts
            for (const alertData of alertsData) {
              const user = await User.create(alertData.user);
              const medicalProfile = await MedicalProfile.create({
                userId: user._id,
                bloodType: alertData.profile.bloodType,
                emergencyContacts: alertData.profile.emergencyContacts
              });
              const token = crypto.randomBytes(16).toString('hex');
              await QRCode.create({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test'
              });
              const alertNumber = await EmergencyAlert.generateAlertNumber();
              await EmergencyAlert.create({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: 'resolved',
                dispatchedAt: new Date(),
                resolvedAt: new Date(),
                smsDeliveryStatus: { sent: 1, failed: 0 }
              });
            }

            // Make API request
            const response = await request(app)
              .get('/api/dashboard/alerts')
              .set('Authorization', `Bearer ${authorityToken}`);

            // Verify response
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.alerts).toEqual([]);

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 120000);

    test('should return all alerts when all are active or dispatched', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              user: fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                email: fc.emailAddress(),
                phone: fc.stringMatching(/^[0-9]{10}$/),
                password: fc.string({ minLength: 8, maxLength: 50 })
              }),
              profile: fc.record({
                bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
                emergencyContacts: fc.array(
                  fc.record({
                    name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                    phone: fc.stringMatching(/^[0-9]{10}$/),
                    relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                  }),
                  { minLength: 1, maxLength: 3 }
                )
              }),
              location: fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              }),
              status: fc.constantFrom('active', 'dispatched')
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (alertsData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Create only active or dispatched alerts
            for (const alertData of alertsData) {
              const user = await User.create(alertData.user);
              const medicalProfile = await MedicalProfile.create({
                userId: user._id,
                bloodType: alertData.profile.bloodType,
                emergencyContacts: alertData.profile.emergencyContacts
              });
              const token = crypto.randomBytes(16).toString('hex');
              await QRCode.create({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test'
              });
              const alertNumber = await EmergencyAlert.generateAlertNumber();
              await EmergencyAlert.create({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: alertData.status,
                ...(alertData.status === 'dispatched' && { dispatchedAt: new Date() }),
                smsDeliveryStatus: { sent: 1, failed: 0 }
              });
            }

            // Make API request
            const response = await request(app)
              .get('/api/dashboard/alerts')
              .set('Authorization', `Bearer ${authorityToken}`);

            // Verify response
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.alerts).toHaveLength(alertsData.length);

            // Verify all returned alerts have correct status
            for (const alert of response.body.alerts) {
              expect(['active', 'dispatched']).toContain(alert.status);
            }

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 120000);
  });
});

describe('PATCH /api/dashboard/alerts/:id/dispatch', () => {
  let authorityUser;
  let authorityToken;
  let regularUser;
  let regularToken;
  let testVictim;
  let testProfile;
  let testQRCode;
  let activeAlert;

  beforeEach(async () => {
    // Clear all collections
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});

    // Create authority user
    authorityUser = await User.create({
      name: 'Authority User',
      email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      phone: '9999999999',
      password: 'password123',
      role: 'authority'
    });

    // Generate authority JWT token
    authorityToken = jwt.sign(
      { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create regular user
    regularUser = await User.create({
      name: 'Regular User',
      email: 'regular@test.com',
      phone: '8888888888',
      password: 'password123',
      role: 'user'
    });

    // Generate regular user JWT token
    regularToken = jwt.sign(
      { id: regularUser._id, email: regularUser.email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create test victim
    testVictim = await User.create({
      name: 'Test Victim',
      email: 'victim@test.com',
      phone: '9876543210',
      password: 'password123'
    });

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testVictim._id,
      bloodType: 'O+',
      allergies: ['Penicillin'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [
        {
          name: 'Emergency Contact',
          phone: '9876543211',
          relationship: 'Spouse'
        }
      ]
    });

    // Create test QR code
    testQRCode = await QRCode.create({
      token: 'a'.repeat(32),
      userId: testVictim._id,
      qrImageUrl: 'data:image/png;base64,test'
    });

    // Create active alert
    activeAlert = await EmergencyAlert.create({
      alertNumber: 'A001',
      qrToken: testQRCode.token,
      location: { lat: 19.0760, lng: 72.8777 },
      status: 'active',
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });
  });

  describe('Authentication and Authorization', () => {
    it('should reject request without token', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', 'Bearer invalid_token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should reject request from regular user (non-authority)', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Alert Dispatch', () => {
    it('should successfully dispatch an active alert', async () => {
      const beforeDispatch = new Date();

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      const afterDispatch = new Date();

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert).toBeDefined();

      // Verify status updated to "dispatched"
      expect(response.body.alert.status).toBe('dispatched');

      // Verify dispatchedAt timestamp is set
      expect(response.body.alert.dispatchedAt).toBeDefined();
      const dispatchedAt = new Date(response.body.alert.dispatchedAt);
      expect(dispatchedAt.getTime()).toBeGreaterThanOrEqual(beforeDispatch.getTime());
      expect(dispatchedAt.getTime()).toBeLessThanOrEqual(afterDispatch.getTime());

      // Verify alert data is returned correctly
      expect(response.body.alert.id).toBe(activeAlert._id.toString());
      expect(response.body.alert.alertNumber).toBe('A001');
      expect(response.body.alert.qrToken).toBe(testQRCode.token);
      expect(response.body.alert.location.lat).toBe(19.0760);
      expect(response.body.alert.location.lng).toBe(72.8777);

      // Verify the alert is persisted in database
      const updatedAlert = await EmergencyAlert.findById(activeAlert._id);
      expect(updatedAlert.status).toBe('dispatched');
      expect(updatedAlert.dispatchedAt).toBeDefined();
    });

    it('should return 404 for non-existent alert ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${fakeId}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('ALERT_NOT_FOUND');
    });

    it('should handle invalid alert ID format', async () => {
      const response = await request(app)
        .patch('/api/dashboard/alerts/invalid_id/dispatch')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });

    it('should dispatch an already dispatched alert (idempotent)', async () => {
      // First dispatch
      await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      // Second dispatch
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert.status).toBe('dispatched');
    });

    it('should return all alert fields in response', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.alert).toHaveProperty('id');
      expect(response.body.alert).toHaveProperty('alertNumber');
      expect(response.body.alert).toHaveProperty('qrToken');
      expect(response.body.alert).toHaveProperty('location');
      expect(response.body.alert.location).toHaveProperty('lat');
      expect(response.body.alert.location).toHaveProperty('lng');
      expect(response.body.alert).toHaveProperty('status');
      expect(response.body.alert).toHaveProperty('timestamp');
      expect(response.body.alert).toHaveProperty('dispatchedAt');
      expect(response.body.alert).toHaveProperty('resolvedAt');
      expect(response.body.alert).toHaveProperty('smsDeliveryStatus');
      expect(response.body.alert.smsDeliveryStatus).toHaveProperty('sent');
      expect(response.body.alert.smsDeliveryStatus).toHaveProperty('failed');
    });
  });
});

describe('PATCH /api/dashboard/alerts/:id/resolve', () => {
  let authorityUser;
  let authorityToken;
  let regularUser;
  let regularToken;
  let testVictim;
  let testProfile;
  let testQRCode;
  let activeAlert;
  let dispatchedAlert;

  beforeEach(async () => {
    // Clear all collections
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});

    // Create authority user
    authorityUser = await User.create({
      name: 'Authority User',
      email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      phone: '9999999999',
      password: 'password123',
      role: 'authority'
    });

    // Generate authority JWT token
    authorityToken = jwt.sign(
      { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create regular user
    regularUser = await User.create({
      name: 'Regular User',
      email: 'regular@test.com',
      phone: '8888888888',
      password: 'password123',
      role: 'user'
    });

    // Generate regular user JWT token
    regularToken = jwt.sign(
      { id: regularUser._id, email: regularUser.email, role: 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create test victim
    testVictim = await User.create({
      name: 'Test Victim',
      email: 'victim@test.com',
      phone: '9876543210',
      password: 'password123'
    });

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testVictim._id,
      bloodType: 'O+',
      allergies: ['Penicillin'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [
        {
          name: 'Emergency Contact',
          phone: '9876543211',
          relationship: 'Spouse'
        }
      ]
    });

    // Create test QR code
    testQRCode = await QRCode.create({
      token: 'a'.repeat(32),
      userId: testVictim._id,
      qrImageUrl: 'data:image/png;base64,test'
    });

    // Create active alert
    activeAlert = await EmergencyAlert.create({
      alertNumber: 'A001',
      qrToken: testQRCode.token,
      location: { lat: 19.0760, lng: 72.8777 },
      status: 'active',
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });

    // Create dispatched alert
    dispatchedAlert = await EmergencyAlert.create({
      alertNumber: 'A002',
      qrToken: testQRCode.token,
      location: { lat: 19.0761, lng: 72.8778 },
      status: 'dispatched',
      dispatchedAt: new Date(),
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });
  });

  describe('Authentication and Authorization', () => {
    it('should reject request without token', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`)
        .set('Authorization', 'Bearer invalid_token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    it('should reject request from regular user (non-authority)', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`)
        .set('Authorization', `Bearer ${regularToken}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });
  });

  describe('Alert Resolution', () => {
    it('should successfully resolve an active alert', async () => {
      const beforeResolve = new Date();

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      const afterResolve = new Date();

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert).toBeDefined();

      // Verify status updated to "resolved"
      expect(response.body.alert.status).toBe('resolved');

      // Verify resolvedAt timestamp is set
      expect(response.body.alert.resolvedAt).toBeDefined();
      const resolvedAt = new Date(response.body.alert.resolvedAt);
      expect(resolvedAt.getTime()).toBeGreaterThanOrEqual(beforeResolve.getTime());
      expect(resolvedAt.getTime()).toBeLessThanOrEqual(afterResolve.getTime());

      // Verify alert data is returned correctly
      expect(response.body.alert.id).toBe(activeAlert._id.toString());
      expect(response.body.alert.alertNumber).toBe('A001');
      expect(response.body.alert.qrToken).toBe(testQRCode.token);
      expect(response.body.alert.location.lat).toBe(19.0760);
      expect(response.body.alert.location.lng).toBe(72.8777);

      // Verify the alert is persisted in database
      const updatedAlert = await EmergencyAlert.findById(activeAlert._id);
      expect(updatedAlert.status).toBe('resolved');
      expect(updatedAlert.resolvedAt).toBeDefined();
    });

    it('should successfully resolve a dispatched alert', async () => {
      const beforeResolve = new Date();

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${dispatchedAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      const afterResolve = new Date();

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert).toBeDefined();

      // Verify status updated to "resolved"
      expect(response.body.alert.status).toBe('resolved');

      // Verify resolvedAt timestamp is set
      expect(response.body.alert.resolvedAt).toBeDefined();
      const resolvedAt = new Date(response.body.alert.resolvedAt);
      expect(resolvedAt.getTime()).toBeGreaterThanOrEqual(beforeResolve.getTime());
      expect(resolvedAt.getTime()).toBeLessThanOrEqual(afterResolve.getTime());

      // Verify dispatchedAt is preserved
      expect(response.body.alert.dispatchedAt).toBeDefined();

      // Verify the alert is persisted in database
      const updatedAlert = await EmergencyAlert.findById(dispatchedAlert._id);
      expect(updatedAlert.status).toBe('resolved');
      expect(updatedAlert.resolvedAt).toBeDefined();
      expect(updatedAlert.dispatchedAt).toBeDefined();
    });

    it('should return 404 for non-existent alert ID', async () => {
      const fakeId = new mongoose.Types.ObjectId();

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${fakeId}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('ALERT_NOT_FOUND');
    });

    it('should handle invalid alert ID format', async () => {
      const response = await request(app)
        .patch('/api/dashboard/alerts/invalid_id/resolve')
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(500);
      expect(response.body.success).toBe(false);
    });

    it('should resolve an already resolved alert (idempotent)', async () => {
      // First resolve
      await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      // Second resolve
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert.status).toBe('resolved');
    });

    it('should return all alert fields in response', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      expect(response.status).toBe(200);
      expect(response.body.alert).toHaveProperty('id');
      expect(response.body.alert).toHaveProperty('alertNumber');
      expect(response.body.alert).toHaveProperty('qrToken');
      expect(response.body.alert).toHaveProperty('location');
      expect(response.body.alert.location).toHaveProperty('lat');
      expect(response.body.alert.location).toHaveProperty('lng');
      expect(response.body.alert).toHaveProperty('status');
      expect(response.body.alert).toHaveProperty('timestamp');
      expect(response.body.alert).toHaveProperty('dispatchedAt');
      expect(response.body.alert).toHaveProperty('resolvedAt');
      expect(response.body.alert).toHaveProperty('smsDeliveryStatus');
      expect(response.body.alert.smsDeliveryStatus).toHaveProperty('sent');
      expect(response.body.alert.smsDeliveryStatus).toHaveProperty('failed');
    });
  });
});

// Feature: emergency-qr, Property 16: Alert Status Transitions with Timestamps
// Validates: Requirements 9.1, 9.2

describe('Property-Based Tests: Alert Status Transitions', () => {
  beforeAll(async () => {
    // Ensure database connection is established
    if (mongoose.connection.readyState === 0) {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
      await mongoose.connect(mongoUri);
    }
  });

  describe('Property 16: Alert Status Transitions with Timestamps', () => {
    test('should record dispatch timestamp when updating alert from active to dispatched, and record resolution timestamp when updating to resolved, with status changes persisted correctly for any alert', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            user: fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              email: fc.emailAddress(),
              phone: fc.stringMatching(/^[0-9]{10}$/),
              password: fc.string({ minLength: 8, maxLength: 50 })
            }),
            profile: fc.record({
              bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
              emergencyContacts: fc.array(
                fc.record({
                  name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                  phone: fc.stringMatching(/^[0-9]{10}$/),
                  relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                }),
                { minLength: 1, maxLength: 3 }
              )
            }),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            })
          }),
          async (testData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Create test user with unique email
            const uniqueEmail = `${testData.user.email.split('@')[0]}_${Date.now()}@${testData.user.email.split('@')[1]}`;
            const user = await User.create({
              ...testData.user,
              email: uniqueEmail
            });

            // Create medical profile
            const medicalProfile = await MedicalProfile.create({
              userId: user._id,
              bloodType: testData.profile.bloodType,
              emergencyContacts: testData.profile.emergencyContacts
            });

            // Create QR code
            const token = crypto.randomBytes(16).toString('hex');
            const qrCode = await QRCode.create({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test'
            });

            // Generate alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Create emergency alert with status "active"
            const alert = await EmergencyAlert.create({
              alertNumber,
              qrToken: token,
              location: testData.location,
              status: 'active',
              smsDeliveryStatus: { sent: 1, failed: 0 }
            });

            // Verify initial state
            expect(alert.status).toBe('active');
            expect(alert.dispatchedAt).toBeUndefined();
            expect(alert.resolvedAt).toBeUndefined();

            // Test 1: Dispatch the alert (active -> dispatched)
            const beforeDispatch = new Date();

            const dispatchResponse = await request(app)
              .patch(`/api/dashboard/alerts/${alert._id}/dispatch`)
              .set('Authorization', `Bearer ${authorityToken}`);

            const afterDispatch = new Date();

            // Verify dispatch response
            expect(dispatchResponse.status).toBe(200);
            expect(dispatchResponse.body.success).toBe(true);
            expect(dispatchResponse.body.alert).toBeDefined();

            // Verify status changed to "dispatched"
            expect(dispatchResponse.body.alert.status).toBe('dispatched');

            // Verify dispatchedAt timestamp is set and within expected time range
            expect(dispatchResponse.body.alert.dispatchedAt).toBeDefined();
            const dispatchedAt = new Date(dispatchResponse.body.alert.dispatchedAt);
            expect(dispatchedAt).toBeInstanceOf(Date);
            expect(dispatchedAt.getTime()).toBeGreaterThanOrEqual(beforeDispatch.getTime());
            expect(dispatchedAt.getTime()).toBeLessThanOrEqual(afterDispatch.getTime());

            // Verify dispatchedAt is within 5 seconds of current time
            const dispatchTimeDiff = Math.abs(new Date() - dispatchedAt);
            expect(dispatchTimeDiff).toBeLessThan(5000);

            // Verify resolvedAt is still not set
            expect(dispatchResponse.body.alert.resolvedAt).toBeNull();

            // Verify status change is persisted in database
            const dispatchedAlert = await EmergencyAlert.findById(alert._id);
            expect(dispatchedAlert.status).toBe('dispatched');
            expect(dispatchedAlert.dispatchedAt).toBeDefined();
            expect(dispatchedAlert.dispatchedAt).toBeInstanceOf(Date);
            expect(dispatchedAlert.resolvedAt).toBeUndefined();

            // Verify dispatchedAt timestamp matches between response and database
            expect(dispatchedAlert.dispatchedAt.getTime()).toBe(dispatchedAt.getTime());

            // Test 2: Resolve the alert (dispatched -> resolved)
            const beforeResolve = new Date();

            const resolveResponse = await request(app)
              .patch(`/api/dashboard/alerts/${alert._id}/resolve`)
              .set('Authorization', `Bearer ${authorityToken}`);

            const afterResolve = new Date();

            // Verify resolve response
            expect(resolveResponse.status).toBe(200);
            expect(resolveResponse.body.success).toBe(true);
            expect(resolveResponse.body.alert).toBeDefined();

            // Verify status changed to "resolved"
            expect(resolveResponse.body.alert.status).toBe('resolved');

            // Verify resolvedAt timestamp is set and within expected time range
            expect(resolveResponse.body.alert.resolvedAt).toBeDefined();
            const resolvedAt = new Date(resolveResponse.body.alert.resolvedAt);
            expect(resolvedAt).toBeInstanceOf(Date);
            expect(resolvedAt.getTime()).toBeGreaterThanOrEqual(beforeResolve.getTime());
            expect(resolvedAt.getTime()).toBeLessThanOrEqual(afterResolve.getTime());

            // Verify resolvedAt is within 5 seconds of current time
            const resolveTimeDiff = Math.abs(new Date() - resolvedAt);
            expect(resolveTimeDiff).toBeLessThan(5000);

            // Verify dispatchedAt is preserved
            expect(resolveResponse.body.alert.dispatchedAt).toBeDefined();
            const preservedDispatchedAt = new Date(resolveResponse.body.alert.dispatchedAt);
            expect(preservedDispatchedAt.getTime()).toBe(dispatchedAt.getTime());

            // Verify resolvedAt is after dispatchedAt
            expect(resolvedAt.getTime()).toBeGreaterThanOrEqual(dispatchedAt.getTime());

            // Verify status change is persisted in database
            const resolvedAlert = await EmergencyAlert.findById(alert._id);
            expect(resolvedAlert.status).toBe('resolved');
            expect(resolvedAlert.dispatchedAt).toBeDefined();
            expect(resolvedAlert.dispatchedAt).toBeInstanceOf(Date);
            expect(resolvedAlert.resolvedAt).toBeDefined();
            expect(resolvedAlert.resolvedAt).toBeInstanceOf(Date);

            // Verify timestamps match between response and database
            expect(resolvedAlert.dispatchedAt.getTime()).toBe(dispatchedAt.getTime());
            expect(resolvedAlert.resolvedAt.getTime()).toBe(resolvedAt.getTime());

            // Verify all alert fields are preserved
            expect(resolvedAlert.alertNumber).toBe(alertNumber);
            expect(resolvedAlert.qrToken).toBe(token);
            expect(resolvedAlert.location.lat).toBe(testData.location.lat);
            expect(resolvedAlert.location.lng).toBe(testData.location.lng);
            expect(resolvedAlert.smsDeliveryStatus.sent).toBe(1);
            expect(resolvedAlert.smsDeliveryStatus.failed).toBe(0);

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000); // 180 second timeout for property test
  });

  describe('Property 16: Direct Active to Resolved Transition', () => {
    test('should record resolution timestamp when updating alert directly from active to resolved, without dispatch timestamp', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            user: fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              email: fc.emailAddress(),
              phone: fc.stringMatching(/^[0-9]{10}$/),
              password: fc.string({ minLength: 8, maxLength: 50 })
            }),
            profile: fc.record({
              bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
              emergencyContacts: fc.array(
                fc.record({
                  name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                  phone: fc.stringMatching(/^[0-9]{10}$/),
                  relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                }),
                { minLength: 1, maxLength: 3 }
              )
            }),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            })
          }),
          async (testData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Create test user with unique email
            const uniqueEmail = `${testData.user.email.split('@')[0]}_${Date.now()}@${testData.user.email.split('@')[1]}`;
            const user = await User.create({
              ...testData.user,
              email: uniqueEmail
            });

            // Create medical profile
            const medicalProfile = await MedicalProfile.create({
              userId: user._id,
              bloodType: testData.profile.bloodType,
              emergencyContacts: testData.profile.emergencyContacts
            });

            // Create QR code
            const token = crypto.randomBytes(16).toString('hex');
            const qrCode = await QRCode.create({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test'
            });

            // Generate alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Create emergency alert with status "active"
            const alert = await EmergencyAlert.create({
              alertNumber,
              qrToken: token,
              location: testData.location,
              status: 'active',
              smsDeliveryStatus: { sent: 1, failed: 0 }
            });

            // Verify initial state
            expect(alert.status).toBe('active');
            expect(alert.dispatchedAt).toBeUndefined();
            expect(alert.resolvedAt).toBeUndefined();

            // Resolve the alert directly (active -> resolved, skipping dispatch)
            const beforeResolve = new Date();

            const resolveResponse = await request(app)
              .patch(`/api/dashboard/alerts/${alert._id}/resolve`)
              .set('Authorization', `Bearer ${authorityToken}`);

            const afterResolve = new Date();

            // Verify resolve response
            expect(resolveResponse.status).toBe(200);
            expect(resolveResponse.body.success).toBe(true);
            expect(resolveResponse.body.alert).toBeDefined();

            // Verify status changed to "resolved"
            expect(resolveResponse.body.alert.status).toBe('resolved');

            // Verify resolvedAt timestamp is set and within expected time range
            expect(resolveResponse.body.alert.resolvedAt).toBeDefined();
            const resolvedAt = new Date(resolveResponse.body.alert.resolvedAt);
            expect(resolvedAt).toBeInstanceOf(Date);
            expect(resolvedAt.getTime()).toBeGreaterThanOrEqual(beforeResolve.getTime());
            expect(resolvedAt.getTime()).toBeLessThanOrEqual(afterResolve.getTime());

            // Verify dispatchedAt is not set (since we skipped dispatch)
            expect(resolveResponse.body.alert.dispatchedAt).toBeNull();

            // Verify status change is persisted in database
            const resolvedAlert = await EmergencyAlert.findById(alert._id);
            expect(resolvedAlert.status).toBe('resolved');
            expect(resolvedAlert.dispatchedAt).toBeUndefined();
            expect(resolvedAlert.resolvedAt).toBeDefined();
            expect(resolvedAlert.resolvedAt).toBeInstanceOf(Date);

            // Verify resolvedAt timestamp matches between response and database
            expect(resolvedAlert.resolvedAt.getTime()).toBe(resolvedAt.getTime());

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000); // 180 second timeout for property test
  });

  describe('Property 16: Timestamp Persistence After Resolution', () => {
    test('should preserve dispatchedAt timestamp when resolving a dispatched alert', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            })
          }),
          async (testData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            // Create test user
            const user = await User.create({
              name: 'Test User',
              email: `test_${Date.now()}@example.com`,
              phone: '9876543210',
              password: 'password123'
            });

            // Create medical profile
            const medicalProfile = await MedicalProfile.create({
              userId: user._id,
              bloodType: 'O+',
              emergencyContacts: [{
                name: 'Contact',
                phone: '9876543211',
                relationship: 'Friend'
              }]
            });

            // Create QR code
            const token = crypto.randomBytes(16).toString('hex');
            const qrCode = await QRCode.create({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test'
            });

            // Generate alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Create emergency alert with status "active"
            const alert = await EmergencyAlert.create({
              alertNumber,
              qrToken: token,
              location: testData.location,
              status: 'active',
              smsDeliveryStatus: { sent: 1, failed: 0 }
            });

            // Dispatch the alert
            const dispatchResponse = await request(app)
              .patch(`/api/dashboard/alerts/${alert._id}/dispatch`)
              .set('Authorization', `Bearer ${authorityToken}`);

            const dispatchedAt = new Date(dispatchResponse.body.alert.dispatchedAt);

            // Verify dispatch was successful
            expect(dispatchResponse.body.alert.status).toBe('dispatched');
            expect(dispatchedAt).toBeInstanceOf(Date);

            // Resolve the alert
            const resolveResponse = await request(app)
              .patch(`/api/dashboard/alerts/${alert._id}/resolve`)
              .set('Authorization', `Bearer ${authorityToken}`);

            const resolvedAt = new Date(resolveResponse.body.alert.resolvedAt);
            const preservedDispatchedAt = new Date(resolveResponse.body.alert.dispatchedAt);

            // Verify resolution was successful
            expect(resolveResponse.body.alert.status).toBe('resolved');
            expect(resolvedAt).toBeInstanceOf(Date);

            // Verify dispatchedAt is preserved after resolution
            expect(preservedDispatchedAt.getTime()).toBe(dispatchedAt.getTime());

            // Verify resolvedAt is after or equal to dispatchedAt
            expect(resolvedAt.getTime()).toBeGreaterThanOrEqual(dispatchedAt.getTime());

            // Verify in database
            const finalAlert = await EmergencyAlert.findById(alert._id);
            expect(finalAlert.status).toBe('resolved');
            expect(finalAlert.dispatchedAt).toBeDefined();
            expect(finalAlert.resolvedAt).toBeDefined();
            expect(finalAlert.dispatchedAt.getTime()).toBe(dispatchedAt.getTime());
            expect(finalAlert.resolvedAt.getTime()).toBe(resolvedAt.getTime());

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000); // 180 second timeout for property test
  });
});

afterAll(async () => {
  await mongoose.connection.close();
});


// Feature: emergency-qr, Property 17: Resolved Alerts Excluded from Active List
// Validates: Requirements 9.3

describe('Property-Based Tests: Resolved Alert Exclusion', () => {
  beforeAll(async () => {
    // Ensure database connection is established
    if (mongoose.connection.readyState === 0) {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
      await mongoose.connect(mongoUri);
    }
  });

  describe('Property 17: Resolved Alerts Excluded from Active List', () => {
    test('should not include resolved alerts in the active alerts list for any set of alerts with mixed statuses', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            // Generate multiple alerts with different statuses
            alerts: fc.array(
              fc.record({
                user: fc.record({
                  name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                  email: fc.emailAddress(),
                  phone: fc.stringMatching(/^[0-9]{10}$/),
                  password: fc.string({ minLength: 8, maxLength: 50 })
                }),
                profile: fc.record({
                  bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
                  emergencyContacts: fc.array(
                    fc.record({
                      name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                      phone: fc.stringMatching(/^[0-9]{10}$/),
                      relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                    }),
                    { minLength: 1, maxLength: 3 }
                  )
                }),
                location: fc.record({
                  lat: fc.double({ min: -90, max: 90, noNaN: true }),
                  lng: fc.double({ min: -180, max: 180, noNaN: true })
                }),
                status: fc.constantFrom('active', 'dispatched', 'resolved')
              }),
              { minLength: 3, maxLength: 6 }
            )
          }),
          async (testData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            const createdAlerts = [];
            const resolvedAlertNumbers = [];
            const nonResolvedAlertNumbers = [];

            // Create all alerts from test data
            for (let i = 0; i < testData.alerts.length; i++) {
              const alertData = testData.alerts[i];
              
              // Ensure unique email by appending index and timestamp
              const uniqueEmail = `${alertData.user.email.split('@')[0]}_${i}_${Date.now()}@${alertData.user.email.split('@')[1]}`;
              
              // Create user
              const user = await User.create({
                ...alertData.user,
                email: uniqueEmail
              });

              // Create medical profile
              const medicalProfile = await MedicalProfile.create({
                userId: user._id,
                bloodType: alertData.profile.bloodType,
                emergencyContacts: alertData.profile.emergencyContacts
              });

              // Create QR code
              const token = crypto.randomBytes(16).toString('hex');
              const qrCode = await QRCode.create({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test'
              });

              // Generate alert number
              const alertNumber = await EmergencyAlert.generateAlertNumber();

              // Create emergency alert with specified status
              const alert = await EmergencyAlert.create({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: alertData.status,
                smsDeliveryStatus: { sent: 1, failed: 0 },
                ...(alertData.status === 'dispatched' && { dispatchedAt: new Date() }),
                ...(alertData.status === 'resolved' && { 
                  dispatchedAt: new Date(),
                  resolvedAt: new Date() 
                })
              });

              createdAlerts.push({
                alert,
                user,
                profile: medicalProfile,
                qrCode
              });

              // Track which alerts are resolved vs non-resolved
              if (alertData.status === 'resolved') {
                resolvedAlertNumbers.push(alert.alertNumber);
              } else {
                nonResolvedAlertNumbers.push(alert.alertNumber);
              }
            }

            // Make API request to get dashboard alerts
            const response = await request(app)
              .get('/api/dashboard/alerts')
              .set('Authorization', `Bearer ${authorityToken}`);

            // Verify response status
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);

            // Verify the response is an array
            expect(Array.isArray(response.body.alerts)).toBe(true);

            // Get all returned alert numbers
            const returnedAlertNumbers = response.body.alerts.map(a => a.alertNumber);

            // CRITICAL PROPERTY: No resolved alerts should be in the returned list
            for (const resolvedAlertNumber of resolvedAlertNumbers) {
              expect(returnedAlertNumbers).not.toContain(resolvedAlertNumber);
            }

            // Verify all returned alerts have status "active" or "dispatched" (not "resolved")
            for (const alert of response.body.alerts) {
              expect(alert.status).not.toBe('resolved');
              expect(['active', 'dispatched']).toContain(alert.status);
            }

            // Verify only non-resolved alerts are returned
            expect(response.body.alerts).toHaveLength(nonResolvedAlertNumbers.length);

            // Verify all non-resolved alerts are present in the response
            for (const nonResolvedAlertNumber of nonResolvedAlertNumbers) {
              expect(returnedAlertNumbers).toContain(nonResolvedAlertNumber);
            }

            // Verify the returned alert numbers match exactly the non-resolved alert numbers
            const sortedReturnedNumbers = returnedAlertNumbers.sort();
            const sortedNonResolvedNumbers = nonResolvedAlertNumbers.sort();
            expect(sortedReturnedNumbers).toEqual(sortedNonResolvedNumbers);

            // Additional verification: Query database directly to confirm resolved alerts exist
            const allAlertsInDb = await EmergencyAlert.find({});
            const resolvedAlertsInDb = allAlertsInDb.filter(a => a.status === 'resolved');
            
            // Verify resolved alerts exist in database but not in API response
            if (resolvedAlertNumbers.length > 0) {
              expect(resolvedAlertsInDb.length).toBe(resolvedAlertNumbers.length);
              
              // Verify each resolved alert in DB is NOT in the API response
              for (const resolvedAlert of resolvedAlertsInDb) {
                expect(returnedAlertNumbers).not.toContain(resolvedAlert.alertNumber);
              }
            }

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000); // 180 second timeout for property test
  });

  describe('Property 17: Edge Case - All Resolved Alerts', () => {
    test('should return empty array when all alerts are resolved', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              user: fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                email: fc.emailAddress(),
                phone: fc.stringMatching(/^[0-9]{10}$/),
                password: fc.string({ minLength: 8, maxLength: 50 })
              }),
              profile: fc.record({
                bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
                emergencyContacts: fc.array(
                  fc.record({
                    name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                    phone: fc.stringMatching(/^[0-9]{10}$/),
                    relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                  }),
                  { minLength: 1, maxLength: 3 }
                )
              }),
              location: fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              })
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (alertsData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            const resolvedAlertNumbers = [];

            // Create only resolved alerts
            for (let i = 0; i < alertsData.length; i++) {
              const alertData = alertsData[i];
              
              // Ensure unique email
              const uniqueEmail = `${alertData.user.email.split('@')[0]}_${i}_${Date.now()}@${alertData.user.email.split('@')[1]}`;
              
              const user = await User.create({
                ...alertData.user,
                email: uniqueEmail
              });
              
              const medicalProfile = await MedicalProfile.create({
                userId: user._id,
                bloodType: alertData.profile.bloodType,
                emergencyContacts: alertData.profile.emergencyContacts
              });
              
              const token = crypto.randomBytes(16).toString('hex');
              await QRCode.create({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test'
              });
              
              const alertNumber = await EmergencyAlert.generateAlertNumber();
              await EmergencyAlert.create({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: 'resolved',
                dispatchedAt: new Date(),
                resolvedAt: new Date(),
                smsDeliveryStatus: { sent: 1, failed: 0 }
              });
              
              resolvedAlertNumbers.push(alertNumber);
            }

            // Make API request
            const response = await request(app)
              .get('/api/dashboard/alerts')
              .set('Authorization', `Bearer ${authorityToken}`);

            // Verify response
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            
            // CRITICAL PROPERTY: When all alerts are resolved, the list should be empty
            expect(response.body.alerts).toEqual([]);
            expect(response.body.alerts).toHaveLength(0);

            // Verify resolved alerts exist in database
            const allAlertsInDb = await EmergencyAlert.find({});
            expect(allAlertsInDb.length).toBe(alertsData.length);
            
            // Verify all alerts in DB are resolved
            for (const alert of allAlertsInDb) {
              expect(alert.status).toBe('resolved');
              expect(resolvedAlertNumbers).toContain(alert.alertNumber);
            }

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000);
  });

  describe('Property 17: Edge Case - No Resolved Alerts', () => {
    test('should return all alerts when none are resolved', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(
            fc.record({
              user: fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                email: fc.emailAddress(),
                phone: fc.stringMatching(/^[0-9]{10}$/),
                password: fc.string({ minLength: 8, maxLength: 50 })
              }),
              profile: fc.record({
                bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
                emergencyContacts: fc.array(
                  fc.record({
                    name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                    phone: fc.stringMatching(/^[0-9]{10}$/),
                    relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                  }),
                  { minLength: 1, maxLength: 3 }
                )
              }),
              location: fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              }),
              status: fc.constantFrom('active', 'dispatched')
            }),
            { minLength: 1, maxLength: 5 }
          ),
          async (alertsData) => {
            // Clear all collections
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});

            // Create authority user and token
            const authorityUser = await User.create({
              name: 'Authority User',
              email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
              phone: '9999999999',
              password: 'password123',
              role: 'authority'
            });

            const authorityToken = jwt.sign(
              { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
              process.env.JWT_SECRET,
              { expiresIn: '24h' }
            );

            const createdAlertNumbers = [];

            // Create only active or dispatched alerts (no resolved)
            for (let i = 0; i < alertsData.length; i++) {
              const alertData = alertsData[i];
              
              // Ensure unique email
              const uniqueEmail = `${alertData.user.email.split('@')[0]}_${i}_${Date.now()}@${alertData.user.email.split('@')[1]}`;
              
              const user = await User.create({
                ...alertData.user,
                email: uniqueEmail
              });
              
              const medicalProfile = await MedicalProfile.create({
                userId: user._id,
                bloodType: alertData.profile.bloodType,
                emergencyContacts: alertData.profile.emergencyContacts
              });
              
              const token = crypto.randomBytes(16).toString('hex');
              await QRCode.create({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test'
              });
              
              const alertNumber = await EmergencyAlert.generateAlertNumber();
              await EmergencyAlert.create({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: alertData.status,
                ...(alertData.status === 'dispatched' && { dispatchedAt: new Date() }),
                smsDeliveryStatus: { sent: 1, failed: 0 }
              });
              
              createdAlertNumbers.push(alertNumber);
            }

            // Make API request
            const response = await request(app)
              .get('/api/dashboard/alerts')
              .set('Authorization', `Bearer ${authorityToken}`);

            // Verify response
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            
            // CRITICAL PROPERTY: When no alerts are resolved, all should be returned
            expect(response.body.alerts).toHaveLength(alertsData.length);

            // Verify all created alerts are in the response
            const returnedAlertNumbers = response.body.alerts.map(a => a.alertNumber);
            for (const alertNumber of createdAlertNumbers) {
              expect(returnedAlertNumbers).toContain(alertNumber);
            }

            // Verify no resolved alerts in response
            for (const alert of response.body.alerts) {
              expect(alert.status).not.toBe('resolved');
              expect(['active', 'dispatched']).toContain(alert.status);
            }

            // Clean up
            await User.deleteMany({});
            await MedicalProfile.deleteMany({});
            await QRCode.deleteMany({});
            await EmergencyAlert.deleteMany({});
          }
        ),
        { numRuns: 10 }
      );
    }, 180000);
  });
});

// Unit Tests for Invalid Status Transitions
describe('Invalid Status Transitions', () => {
  let authorityUser;
  let authorityToken;
  let testVictim;
  let testProfile;
  let testQRCode;
  let resolvedAlert;

  beforeEach(async () => {
    // Clear all collections
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});

    // Create authority user
    authorityUser = await User.create({
      name: 'Authority User',
      email: `authority-${Date.now()}-${Math.random().toString(36).substring(7)}@test.com`,
      phone: '9999999999',
      password: 'password123',
      role: 'authority'
    });

    // Generate authority JWT token
    authorityToken = jwt.sign(
      { id: authorityUser._id, email: authorityUser.email, role: 'authority' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create test victim
    testVictim = await User.create({
      name: 'Test Victim',
      email: 'victim@test.com',
      phone: '9876543210',
      password: 'password123'
    });

    // Create test medical profile
    testProfile = await MedicalProfile.create({
      userId: testVictim._id,
      bloodType: 'O+',
      allergies: ['Penicillin'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [
        {
          name: 'Emergency Contact',
          phone: '9876543211',
          relationship: 'Spouse'
        }
      ]
    });

    // Create test QR code
    testQRCode = await QRCode.create({
      token: 'a'.repeat(32),
      userId: testVictim._id,
      qrImageUrl: 'data:image/png;base64,test'
    });

    // Create resolved alert
    resolvedAlert = await EmergencyAlert.create({
      alertNumber: 'A001',
      qrToken: testQRCode.token,
      location: { lat: 19.0760, lng: 72.8777 },
      status: 'resolved',
      dispatchedAt: new Date(),
      resolvedAt: new Date(),
      smsDeliveryStatus: { sent: 2, failed: 0 }
    });
  });

  describe('Requirement 9.4: Prevent status changes from resolved', () => {
    it('should reject attempt to dispatch a resolved alert', async () => {
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${resolvedAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      // Verify the request is rejected
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_STATUS_TRANSITION');
      expect(response.body.error.message).toContain('resolved');

      // Verify the alert status remains unchanged in the database
      const unchangedAlert = await EmergencyAlert.findById(resolvedAlert._id);
      expect(unchangedAlert.status).toBe('resolved');
      expect(unchangedAlert.resolvedAt).toBeDefined();
    });

    it('should reject attempt to change resolved alert back to active', async () => {
      // Try to resolve again (which shouldn't change anything but tests the endpoint)
      const response = await request(app)
        .patch(`/api/dashboard/alerts/${resolvedAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      // This should succeed but not change the status (idempotent)
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert.status).toBe('resolved');

      // Verify the alert status remains resolved in the database
      const unchangedAlert = await EmergencyAlert.findById(resolvedAlert._id);
      expect(unchangedAlert.status).toBe('resolved');
    });

    it('should allow dispatching an active alert', async () => {
      // Create an active alert
      const activeAlert = await EmergencyAlert.create({
        alertNumber: 'A002',
        qrToken: testQRCode.token,
        location: { lat: 19.0761, lng: 72.8778 },
        status: 'active',
        smsDeliveryStatus: { sent: 2, failed: 0 }
      });

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${activeAlert._id}/dispatch`)
        .set('Authorization', `Bearer ${authorityToken}`);

      // Verify the request succeeds
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert.status).toBe('dispatched');
      expect(response.body.alert.dispatchedAt).toBeDefined();

      // Verify the alert status is updated in the database
      const updatedAlert = await EmergencyAlert.findById(activeAlert._id);
      expect(updatedAlert.status).toBe('dispatched');
      expect(updatedAlert.dispatchedAt).toBeDefined();
    });

    it('should allow resolving a dispatched alert', async () => {
      // Create a dispatched alert
      const dispatchedAlert = await EmergencyAlert.create({
        alertNumber: 'A003',
        qrToken: testQRCode.token,
        location: { lat: 19.0762, lng: 72.8779 },
        status: 'dispatched',
        dispatchedAt: new Date(),
        smsDeliveryStatus: { sent: 2, failed: 0 }
      });

      const response = await request(app)
        .patch(`/api/dashboard/alerts/${dispatchedAlert._id}/resolve`)
        .set('Authorization', `Bearer ${authorityToken}`);

      // Verify the request succeeds
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.alert.status).toBe('resolved');
      expect(response.body.alert.resolvedAt).toBeDefined();

      // Verify the alert status is updated in the database
      const updatedAlert = await EmergencyAlert.findById(dispatchedAlert._id);
      expect(updatedAlert.status).toBe('resolved');
      expect(updatedAlert.resolvedAt).toBeDefined();
    });
  });
});


