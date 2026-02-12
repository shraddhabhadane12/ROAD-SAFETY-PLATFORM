const fc = require('fast-check');
const mongoose = require('mongoose');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const QRCode = require('../models/QRCode');
const EmergencyAlert = require('../models/EmergencyAlert');

// Load environment variables
require('dotenv').config();

// Feature: emergency-qr, Property 19: Automatic Timestamp Generation
// Validates: Requirements 12.3

describe('Property-Based Tests: Automatic Timestamps', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear all collections before each test
    await User.deleteMany({});
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});
  });

  describe('Property 19: Automatic Timestamp Generation', () => {
    test('should automatically generate createdAt timestamp within 1 second for User records', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Capture time before creation
            const beforeTime = new Date();

            // Create user
            const user = new User({
              name: userData.name,
              email: `${Date.now()}-${Math.random().toString(36).substring(7)}-${userData.email}`,
              phone: userData.phone,
              password: userData.password
            });
            await user.save();

            // Capture time after creation
            const afterTime = new Date();

            // Retrieve user from database
            const savedUser = await User.findById(user._id);

            // Assertions
            expect(savedUser.createdAt).toBeDefined();
            expect(savedUser.createdAt).toBeInstanceOf(Date);
            expect(savedUser.updatedAt).toBeDefined();
            expect(savedUser.updatedAt).toBeInstanceOf(Date);

            // Verify createdAt is within 1 second of current time
            const createdAtTime = savedUser.createdAt.getTime();
            const beforeTimeMs = beforeTime.getTime();
            const afterTimeMs = afterTime.getTime();

            expect(createdAtTime).toBeGreaterThanOrEqual(beforeTimeMs - 1000);
            expect(createdAtTime).toBeLessThanOrEqual(afterTimeMs + 1000);

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000);

    test('should automatically generate createdAt timestamp within 1 second for MedicalProfile records', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
            allergies: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 }),
            medications: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 }),
            conditions: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 })
          }),
          async (profileData) => {
            // Create a user first
            const user = new User({
              name: 'Test User',
              email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
              phone: '1234567890',
              password: 'password123'
            });
            await user.save();

            // Capture time before creation
            const beforeTime = new Date();

            // Create medical profile
            const profile = new MedicalProfile({
              userId: user._id,
              bloodType: profileData.bloodType,
              allergies: profileData.allergies,
              medications: profileData.medications,
              conditions: profileData.conditions,
              emergencyContacts: [{
                name: 'Emergency Contact',
                phone: '9876543210',
                relationship: 'Family'
              }]
            });
            await profile.save();

            // Capture time after creation
            const afterTime = new Date();

            // Retrieve profile from database
            const savedProfile = await MedicalProfile.findById(profile._id);

            // Assertions
            expect(savedProfile.createdAt).toBeDefined();
            expect(savedProfile.createdAt).toBeInstanceOf(Date);
            expect(savedProfile.updatedAt).toBeDefined();
            expect(savedProfile.updatedAt).toBeInstanceOf(Date);

            // Verify createdAt is within 1 second of current time
            const createdAtTime = savedProfile.createdAt.getTime();
            const beforeTimeMs = beforeTime.getTime();
            const afterTimeMs = afterTime.getTime();

            expect(createdAtTime).toBeGreaterThanOrEqual(beforeTimeMs - 1000);
            expect(createdAtTime).toBeLessThanOrEqual(afterTimeMs + 1000);

            // Clean up
            await MedicalProfile.findByIdAndDelete(profile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000);

    test('should automatically generate createdAt timestamp within 1 second for QRCode records', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            token: fc.string({ minLength: 32, maxLength: 32 }),
            qrImageUrl: fc.webUrl()
          }),
          async (qrData) => {
            // Create a user first
            const user = new User({
              name: 'Test User',
              email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
              phone: '1234567890',
              password: 'password123'
            });
            await user.save();

            // Capture time before creation
            const beforeTime = new Date();

            // Create QR code
            const qrCode = new QRCode({
              token: qrData.token,
              userId: user._id,
              qrImageUrl: qrData.qrImageUrl
            });
            await qrCode.save();

            // Capture time after creation
            const afterTime = new Date();

            // Retrieve QR code from database
            const savedQRCode = await QRCode.findById(qrCode._id);

            // Assertions
            expect(savedQRCode.createdAt).toBeDefined();
            expect(savedQRCode.createdAt).toBeInstanceOf(Date);
            expect(savedQRCode.updatedAt).toBeDefined();
            expect(savedQRCode.updatedAt).toBeInstanceOf(Date);

            // Verify createdAt is within 1 second of current time
            const createdAtTime = savedQRCode.createdAt.getTime();
            const beforeTimeMs = beforeTime.getTime();
            const afterTimeMs = afterTime.getTime();

            expect(createdAtTime).toBeGreaterThanOrEqual(beforeTimeMs - 1000);
            expect(createdAtTime).toBeLessThanOrEqual(afterTimeMs + 1000);

            // Clean up
            await QRCode.findByIdAndDelete(qrCode._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000);

    test('should automatically generate createdAt timestamp within 1 second for EmergencyAlert records', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            token: fc.string({ minLength: 32, maxLength: 32 }),
            lat: fc.double({ min: -90, max: 90 }),
            lng: fc.double({ min: -180, max: 180 })
          }),
          async (alertData) => {
            // Create a user first
            const user = new User({
              name: 'Test User',
              email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
              phone: '1234567890',
              password: 'password123'
            });
            await user.save();

            // Create QR code
            const qrCode = new QRCode({
              token: alertData.token,
              userId: user._id,
              qrImageUrl: 'https://example.com/qr.png'
            });
            await qrCode.save();

            // Generate alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Capture time before creation
            const beforeTime = new Date();

            // Create emergency alert
            const alert = new EmergencyAlert({
              alertNumber: alertNumber,
              qrToken: alertData.token,
              location: {
                lat: alertData.lat,
                lng: alertData.lng
              }
            });
            await alert.save();

            // Capture time after creation
            const afterTime = new Date();

            // Retrieve alert from database
            const savedAlert = await EmergencyAlert.findById(alert._id);

            // Assertions
            expect(savedAlert.createdAt).toBeDefined();
            expect(savedAlert.createdAt).toBeInstanceOf(Date);
            expect(savedAlert.updatedAt).toBeDefined();
            expect(savedAlert.updatedAt).toBeInstanceOf(Date);

            // Verify createdAt is within 1 second of current time
            const createdAtTime = savedAlert.createdAt.getTime();
            const beforeTimeMs = beforeTime.getTime();
            const afterTimeMs = afterTime.getTime();

            expect(createdAtTime).toBeGreaterThanOrEqual(beforeTimeMs - 1000);
            expect(createdAtTime).toBeLessThanOrEqual(afterTimeMs + 1000);

            // Clean up
            await EmergencyAlert.findByIdAndDelete(alert._id);
            await QRCode.findByIdAndDelete(qrCode._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000);
  });
});

