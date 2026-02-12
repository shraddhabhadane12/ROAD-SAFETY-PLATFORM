const fc = require('fast-check');
const mongoose = require('mongoose');
const MedicalProfile = require('../models/MedicalProfile');
const User = require('../models/User');

// Load environment variables
require('dotenv').config();

// Feature: emergency-qr, Property 4: Medical Profile Storage Preserves Data
// Validates: Requirements 2.1, 2.3

describe('Property-Based Tests: Medical Profile', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections before each test
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
  });

  describe('Property 4: Medical Profile Storage Preserves Data', () => {
    test('should preserve all medical profile data for any valid profile', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            bloodType: fc.constantFrom('A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'),
            allergies: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 10 }),
            medications: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 10 }),
            conditions: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 10 }),
            emergencyContacts: fc.array(
              fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                phone: fc.stringMatching(/^[0-9]{10}$/),
                relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
              }),
              { minLength: 1, maxLength: 5 }
            )
          }),
          async (profileData) => {
            // Create a user first (required for userId reference)
            const user = new User({
              name: 'Test User',
              email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
              phone: '1234567890',
              password: 'password123'
            });
            await user.save();

            // Create medical profile
            const profile = new MedicalProfile({
              userId: user._id,
              ...profileData
            });
            await profile.save();

            // Retrieve profile from database
            const savedProfile = await MedicalProfile.findById(profile._id);

            // Assertions - verify all data is preserved exactly
            expect(savedProfile).toBeDefined();
            expect(savedProfile.userId.toString()).toBe(user._id.toString());
            expect(savedProfile.bloodType).toBe(profileData.bloodType);
            expect(savedProfile.allergies).toEqual(profileData.allergies);
            expect(savedProfile.medications).toEqual(profileData.medications);
            expect(savedProfile.conditions).toEqual(profileData.conditions);
            expect(savedProfile.emergencyContacts.length).toBe(profileData.emergencyContacts.length);

            // Verify each emergency contact is preserved
            savedProfile.emergencyContacts.forEach((contact, index) => {
              expect(contact.name).toBe(profileData.emergencyContacts[index].name);
              expect(contact.phone).toBe(profileData.emergencyContacts[index].phone);
              expect(contact.relationship).toBe(profileData.emergencyContacts[index].relationship);
            });

            // Verify timestamps are created
            expect(savedProfile.createdAt).toBeDefined();
            expect(savedProfile.updatedAt).toBeDefined();

            // Clean up
            await MedicalProfile.findByIdAndDelete(profile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });

  // Feature: emergency-qr, Property 5: Blood Type Validation
  // Validates: Requirements 2.4
  describe('Property 5: Blood Type Validation', () => {
    test('should reject profiles with invalid blood types', async () => {
      const validBloodTypes = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
      
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 10 }).filter(s => !validBloodTypes.includes(s)),
          async (invalidBloodType) => {
            // Create a user first (required for userId reference)
            const user = new User({
              name: 'Test User',
              email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
              phone: '1234567890',
              password: 'password123'
            });
            await user.save();

            // Attempt to create medical profile with invalid blood type
            const profile = new MedicalProfile({
              userId: user._id,
              bloodType: invalidBloodType,
              allergies: [],
              medications: [],
              conditions: [],
              emergencyContacts: [{
                name: 'Emergency Contact',
                phone: '9876543210',
                relationship: 'Family'
              }]
            });

            // Should throw validation error
            let errorThrown = false;
            try {
              await profile.save();
            } catch (error) {
              errorThrown = true;
              expect(error.name).toBe('ValidationError');
              expect(error.errors.bloodType).toBeDefined();
            }

            expect(errorThrown).toBe(true);

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });
});

