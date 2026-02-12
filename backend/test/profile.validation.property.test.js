const fc = require('fast-check');
const mongoose = require('mongoose');
const MedicalProfile = require('../models/MedicalProfile');
const User = require('../models/User');

// Load environment variables
require('dotenv').config();

// Feature: emergency-qr, Property 18: Profile Validation Before Storage
// Validates: Requirements 12.2

describe('Property-Based Tests: Medical Profile Validation', () => {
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

  describe('Property 18: Profile Validation Before Storage', () => {
    test('should reject profiles missing required fields (blood type or emergency contacts)', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            missingField: fc.constantFrom('bloodType', 'emergencyContacts', 'both'),
            allergies: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 }),
            medications: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 }),
            conditions: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { maxLength: 5 })
          }),
          async (testData) => {
            // Create a user first (required for userId reference)
            const user = new User({
              name: 'Test User',
              email: `test-${Date.now()}-${Math.random().toString(36).substring(7)}@example.com`,
              phone: '1234567890',
              password: 'password123'
            });
            await user.save();

            // Build profile data based on which field is missing
            const profileData = {
              userId: user._id,
              allergies: testData.allergies,
              medications: testData.medications,
              conditions: testData.conditions
            };

            // Add or omit fields based on test case
            if (testData.missingField !== 'bloodType' && testData.missingField !== 'both') {
              profileData.bloodType = 'A+';
            }

            if (testData.missingField !== 'emergencyContacts' && testData.missingField !== 'both') {
              profileData.emergencyContacts = [{
                name: 'Emergency Contact',
                phone: '9876543210',
                relationship: 'Family'
              }];
            } else {
              // Test with empty array or missing field
              if (Math.random() > 0.5) {
                profileData.emergencyContacts = [];
              }
              // else: field is completely missing
            }

            // Attempt to create medical profile with missing required fields
            const profile = new MedicalProfile(profileData);

            // Should throw validation error
            let errorThrown = false;
            let validationError = null;
            try {
              await profile.save();
            } catch (error) {
              errorThrown = true;
              validationError = error;
              expect(error.name).toBe('ValidationError');
              
              // Verify the correct field is flagged as invalid
              if (testData.missingField === 'bloodType' || testData.missingField === 'both') {
                expect(error.errors.bloodType).toBeDefined();
              }
              if (testData.missingField === 'emergencyContacts' || testData.missingField === 'both') {
                expect(error.errors.emergencyContacts).toBeDefined();
              }
            }

            // Validation error must be thrown
            expect(errorThrown).toBe(true);
            expect(validationError).not.toBeNull();

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });
});

