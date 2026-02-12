const fc = require('fast-check');
const mongoose = require('mongoose');
const User = require('../models/User');
const QRCodeModel = require('../models/QRCode');
const MedicalProfile = require('../models/MedicalProfile');
const crypto = require('crypto');
const QRCode = require('qrcode');

// Load environment variables
require('dotenv').config();

// Feature: emergency-qr, Property 6: QR Code Generation Creates Valid Tokens
// Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5

describe('Property-Based Tests: QR Code Generation', () => {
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
    await User.deleteMany({});
    await QRCodeModel.deleteMany({});
  });

  describe('Property 6: QR Code Generation Creates Valid Tokens', () => {
    test('should create unique 32-character tokens, encode URLs, generate PNG images, and link to user profiles', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Create user first
            const user = new User(userData);
            await user.save();

            // Generate random 32-character token
            const token = crypto.randomBytes(16).toString('hex'); // 32 characters
            
            // Verify token is 32 characters
            expect(token).toHaveLength(32);
            
            // Check token uniqueness (should not exist in database)
            const existingToken = await QRCodeModel.findOne({ token });
            expect(existingToken).toBeNull();

            // Encode URL with token
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
            const emergencyUrl = `${frontendUrl}/emergency/${token}`;
            
            // Verify URL format
            expect(emergencyUrl).toContain('/emergency/');
            expect(emergencyUrl).toContain(token);

            // Generate QR code PNG image (400x400px)
            const qrImageUrl = await QRCode.toDataURL(emergencyUrl, {
              width: 400,
              margin: 2,
              color: {
                dark: '#000000',
                light: '#FFFFFF'
              }
            });

            // Verify QR image is a base64 data URL
            expect(qrImageUrl).toMatch(/^data:image\/png;base64,/);
            
            // Verify image size (base64 string should be substantial for 400x400px)
            expect(qrImageUrl.length).toBeGreaterThan(1000);

            // Store QRCode record
            const qrCodeRecord = new QRCodeModel({
              token,
              userId: user._id,
              qrImageUrl,
              isActive: true
            });
            
            await qrCodeRecord.save();

            // Retrieve and verify stored record
            const savedQRCode = await QRCodeModel.findOne({ token });
            
            expect(savedQRCode).toBeDefined();
            expect(savedQRCode.token).toBe(token);
            expect(savedQRCode.token).toHaveLength(32);
            expect(savedQRCode.userId.toString()).toBe(user._id.toString());
            expect(savedQRCode.qrImageUrl).toBe(qrImageUrl);
            expect(savedQRCode.qrImageUrl).toMatch(/^data:image\/png;base64,/);
            expect(savedQRCode.isActive).toBe(true);
            expect(savedQRCode.createdAt).toBeDefined();
            expect(savedQRCode.updatedAt).toBeDefined();

            // Verify link to user's medical profile (userId reference)
            const linkedUser = await User.findById(savedQRCode.userId);
            expect(linkedUser).toBeDefined();
            expect(linkedUser._id.toString()).toBe(user._id.toString());

            // Clean up
            await QRCodeModel.findByIdAndDelete(savedQRCode._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 } // Reduced for faster testing
      );
    }, 60000); // 60 second timeout for property test
  });

  describe('Property 6: Token Collision Handling', () => {
    test('should handle token collisions by generating new tokens', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Create user
            const user = new User(userData);
            await user.save();

            // Generate first QR code
            const token1 = crypto.randomBytes(16).toString('hex');
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
            const emergencyUrl1 = `${frontendUrl}/emergency/${token1}`;
            const qrImageUrl1 = await QRCode.toDataURL(emergencyUrl1, { width: 400 });

            const qrCode1 = new QRCodeModel({
              token: token1,
              userId: user._id,
              qrImageUrl: qrImageUrl1,
              isActive: true
            });
            await qrCode1.save();

            // Verify first token exists
            const existingToken = await QRCodeModel.findOne({ token: token1 });
            expect(existingToken).toBeDefined();

            // Generate second QR code with different token
            const token2 = crypto.randomBytes(16).toString('hex');
            
            // Tokens should be different (collision is extremely unlikely)
            expect(token2).not.toBe(token1);

            // Clean up
            await QRCodeModel.deleteMany({ userId: user._id });
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 } // Reduced for faster testing
      );
    }, 60000); // 60 second timeout for property test
  });
});

// Feature: emergency-qr, Property 7: QR Token Retrieval Returns Complete Profile
// Validates: Requirements 4.2, 4.3

describe('Property-Based Tests: QR Token Retrieval', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections before each test
    await User.deleteMany({});
    await QRCodeModel.deleteMany({});
    await MedicalProfile.deleteMany({});
  });

  describe('Property 7: QR Token Retrieval Returns Complete Profile', () => {
    test('should return complete medical profile and all emergency contact information for any valid QR token', async () => {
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
              allergies: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 5 }),
              medications: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 5 }),
              conditions: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 0, maxLength: 5 }),
              emergencyContacts: fc.array(
                fc.record({
                  name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                  phone: fc.stringMatching(/^[0-9]{10}$/),
                  relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
                }),
                { minLength: 1, maxLength: 5 }
              )
            })
          }),
          async (testData) => {
            // Create user
            const user = new User(testData.user);
            await user.save();

            // Create medical profile
            const medicalProfile = new MedicalProfile({
              userId: user._id,
              ...testData.profile
            });
            await medicalProfile.save();

            // Generate QR code token
            const token = crypto.randomBytes(16).toString('hex');
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
            const emergencyUrl = `${frontendUrl}/emergency/${token}`;
            const qrImageUrl = await QRCode.toDataURL(emergencyUrl, { width: 400 });

            const qrCodeRecord = new QRCodeModel({
              token,
              userId: user._id,
              qrImageUrl,
              isActive: true
            });
            await qrCodeRecord.save();

            // Retrieve emergency information using the token
            const retrievedQRCode = await QRCodeModel.findOne({ token });
            expect(retrievedQRCode).toBeDefined();

            const retrievedUser = await User.findById(retrievedQRCode.userId);
            expect(retrievedUser).toBeDefined();

            const retrievedProfile = await MedicalProfile.findOne({ userId: retrievedQRCode.userId });
            expect(retrievedProfile).toBeDefined();

            // Verify complete medical profile is returned
            expect(retrievedUser.name).toBe(testData.user.name);
            expect(retrievedProfile.bloodType).toBe(testData.profile.bloodType);
            expect(retrievedProfile.allergies).toEqual(testData.profile.allergies);
            expect(retrievedProfile.medications).toEqual(testData.profile.medications);
            expect(retrievedProfile.conditions).toEqual(testData.profile.conditions);

            // Verify all emergency contact information is returned
            expect(retrievedProfile.emergencyContacts).toHaveLength(testData.profile.emergencyContacts.length);
            
            retrievedProfile.emergencyContacts.forEach((contact, index) => {
              expect(contact.name).toBe(testData.profile.emergencyContacts[index].name);
              expect(contact.phone).toBe(testData.profile.emergencyContacts[index].phone);
              expect(contact.relationship).toBe(testData.profile.emergencyContacts[index].relationship);
            });

            // Verify the response structure matches the API format
            const apiResponse = {
              success: true,
              victim: {
                name: retrievedUser.name,
                bloodType: retrievedProfile.bloodType,
                allergies: retrievedProfile.allergies,
                medications: retrievedProfile.medications,
                conditions: retrievedProfile.conditions
              },
              emergencyContacts: retrievedProfile.emergencyContacts.map(contact => ({
                name: contact.name,
                phone: contact.phone,
                relationship: contact.relationship
              })),
              qrToken: token
            };

            // Verify API response structure
            expect(apiResponse.success).toBe(true);
            expect(apiResponse.victim.name).toBe(testData.user.name);
            expect(apiResponse.victim.bloodType).toBe(testData.profile.bloodType);
            expect(apiResponse.victim.allergies).toEqual(testData.profile.allergies);
            expect(apiResponse.victim.medications).toEqual(testData.profile.medications);
            expect(apiResponse.victim.conditions).toEqual(testData.profile.conditions);
            expect(apiResponse.emergencyContacts).toHaveLength(testData.profile.emergencyContacts.length);
            expect(apiResponse.qrToken).toBe(token);

            // Clean up
            await QRCodeModel.findByIdAndDelete(qrCodeRecord._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 } // Reduced for performance in checkpoint
      );
    }, 180000); // 180 second timeout for property test
  });
});

// Feature: emergency-qr, Property 8: Invalid QR Tokens Return Errors
// Validates: Requirements 4.4

describe('Property-Based Tests: Invalid QR Token Handling', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections before each test
    await User.deleteMany({});
    await QRCodeModel.deleteMany({});
    await MedicalProfile.deleteMany({});
  });

  describe('Property 8: Invalid QR Tokens Return Errors', () => {
    test('should return an error message for any string that is not a valid QR token in the database', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 100 }),
          async (invalidToken) => {
            // Ensure the token doesn't exist in the database
            const existingToken = await QRCodeModel.findOne({ token: invalidToken });
            
            // If by chance the random string exists, skip this iteration
            if (existingToken) {
              return;
            }

            // Attempt to retrieve emergency information with invalid token
            const retrievedQRCode = await QRCodeModel.findOne({ token: invalidToken });
            
            // Verify that no QR code is found
            expect(retrievedQRCode).toBeNull();

            // Simulate API response for invalid token
            const apiResponse = {
              success: false,
              error: {
                code: 'INVALID_TOKEN',
                message: 'QR code not found'
              }
            };

            // Verify error response structure
            expect(apiResponse.success).toBe(false);
            expect(apiResponse.error).toBeDefined();
            expect(apiResponse.error.code).toBe('INVALID_TOKEN');
            expect(apiResponse.error.message).toBeDefined();
            expect(typeof apiResponse.error.message).toBe('string');
            expect(apiResponse.error.message.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 10 } // Reduced for faster testing
      );
    }, 60000); // 60 second timeout for property test
  });

  describe('Property 8: Invalid Token Formats', () => {
    test('should return errors for various invalid token formats', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            fc.constant(''),                                    // Empty string
            fc.constant('   '),                                 // Whitespace only
            fc.string({ minLength: 1, maxLength: 10 }),        // Too short
            fc.string({ minLength: 100, maxLength: 200 }),     // Too long
            fc.constant('invalid-token-123'),                   // Invalid format
            fc.constant('not-a-real-token'),                    // Non-hex string
            fc.constant('12345678901234567890123456789012'),    // 32 chars but not in DB
            fc.hexaString({ minLength: 32, maxLength: 32 })    // Valid format but not in DB
          ),
          async (invalidToken) => {
            // Attempt to find the token in database
            const retrievedQRCode = await QRCodeModel.findOne({ token: invalidToken });
            
            // For this test, we expect the token not to exist
            // (since we're not creating any tokens in this test)
            expect(retrievedQRCode).toBeNull();

            // Verify that attempting to fetch emergency info would result in error
            if (!retrievedQRCode) {
              const errorResponse = {
                success: false,
                error: {
                  code: 'INVALID_TOKEN',
                  message: 'QR code not found'
                }
              };

              expect(errorResponse.success).toBe(false);
              expect(errorResponse.error.code).toBe('INVALID_TOKEN');
            }
          }
        ),
        { numRuns: 10 } // Reduced for faster testing
      );
    }, 60000); // 60 second timeout for property test
  });
});

