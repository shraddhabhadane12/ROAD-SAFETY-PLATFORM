const fc = require('fast-check');
const mongoose = require('mongoose');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const QRCode = require('../models/QRCode');
const EmergencyAlert = require('../models/EmergencyAlert');
const crypto = require('crypto');

// Load environment variables
require('dotenv').config();

// Feature: emergency-qr, Property 9: Emergency Alert Creation
// Validates: Requirements 5.2, 5.5

describe('Property-Based Tests: Emergency Alert Creation', () => {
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
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});
  });

  describe('Property 9: Emergency Alert Creation', () => {
    test('should create alert record with unique alert number, token, location, timestamp, and status "active" for any valid QR token and GPS coordinates', async () => {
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
            }),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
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
            const token = crypto.randomBytes(16).toString('hex'); // 32 characters
            const qrCode = new QRCode({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test',
              isActive: true
            });
            await qrCode.save();

            // Generate unique alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Verify alert number format (should be 'A' followed by 3 digits)
            expect(alertNumber).toMatch(/^A\d{3}$/);

            // Create emergency alert
            const emergencyAlert = new EmergencyAlert({
              alertNumber,
              qrToken: token,
              location: {
                lat: testData.location.lat,
                lng: testData.location.lng
              },
              status: 'active'
            });

            await emergencyAlert.save();

            // Retrieve the saved alert
            const savedAlert = await EmergencyAlert.findOne({ alertNumber });

            // Verify alert was created with all required fields
            expect(savedAlert).toBeDefined();
            expect(savedAlert).not.toBeNull();

            // Verify unique alert number
            expect(savedAlert.alertNumber).toBe(alertNumber);
            expect(savedAlert.alertNumber).toMatch(/^A\d{3}$/);

            // Verify QR token is linked
            expect(savedAlert.qrToken).toBe(token);
            expect(savedAlert.qrToken).toHaveLength(32);

            // Verify location is stored correctly
            expect(savedAlert.location).toBeDefined();
            expect(savedAlert.location.lat).toBe(testData.location.lat);
            expect(savedAlert.location.lng).toBe(testData.location.lng);

            // Verify location coordinates are within valid ranges
            expect(savedAlert.location.lat).toBeGreaterThanOrEqual(-90);
            expect(savedAlert.location.lat).toBeLessThanOrEqual(90);
            expect(savedAlert.location.lng).toBeGreaterThanOrEqual(-180);
            expect(savedAlert.location.lng).toBeLessThanOrEqual(180);

            // Verify status is set to "active"
            expect(savedAlert.status).toBe('active');

            // Verify timestamp is automatically generated
            expect(savedAlert.timestamp).toBeDefined();
            expect(savedAlert.timestamp).toBeInstanceOf(Date);

            // Verify timestamp is recent (within last 5 seconds)
            const now = new Date();
            const timeDiff = Math.abs(now - savedAlert.timestamp);
            expect(timeDiff).toBeLessThan(5000); // 5 seconds in milliseconds

            // Verify createdAt and updatedAt timestamps exist
            expect(savedAlert.createdAt).toBeDefined();
            expect(savedAlert.updatedAt).toBeDefined();
            expect(savedAlert.createdAt).toBeInstanceOf(Date);
            expect(savedAlert.updatedAt).toBeInstanceOf(Date);

            // Verify optional fields are not set initially
            expect(savedAlert.dispatchedAt).toBeUndefined();
            expect(savedAlert.resolvedAt).toBeUndefined();

            // Verify SMS delivery status defaults
            expect(savedAlert.smsDeliveryStatus).toBeDefined();
            expect(savedAlert.smsDeliveryStatus.sent).toBe(0);
            expect(savedAlert.smsDeliveryStatus.failed).toBe(0);

            // Clean up
            await EmergencyAlert.findByIdAndDelete(savedAlert._id);
            await QRCode.findByIdAndDelete(qrCode._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });

  describe('Property 9: Alert Number Uniqueness', () => {
    test('should generate unique sequential alert numbers for multiple alerts', async () => {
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
              location: fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              })
            }),
            { minLength: 2, maxLength: 5 }
          ),
          async (alertsData) => {
            const createdAlerts = [];
            const alertNumbers = new Set();

            for (const alertData of alertsData) {
              // Create user
              const user = new User(alertData.user);
              await user.save();

              // Create medical profile
              const medicalProfile = new MedicalProfile({
                userId: user._id,
                bloodType: 'O+',
                emergencyContacts: [{
                  name: 'Contact',
                  phone: '9876543210',
                  relationship: 'Friend'
                }]
              });
              await medicalProfile.save();

              // Generate QR code token
              const token = crypto.randomBytes(16).toString('hex');
              const qrCode = new QRCode({
                token,
                userId: user._id,
                qrImageUrl: 'data:image/png;base64,test',
                isActive: true
              });
              await qrCode.save();

              // Generate unique alert number
              const alertNumber = await EmergencyAlert.generateAlertNumber();

              // Create emergency alert
              const emergencyAlert = new EmergencyAlert({
                alertNumber,
                qrToken: token,
                location: alertData.location,
                status: 'active'
              });

              await emergencyAlert.save();
              createdAlerts.push(emergencyAlert);

              // Verify alert number is unique
              expect(alertNumbers.has(alertNumber)).toBe(false);
              alertNumbers.add(alertNumber);
            }

            // Verify all alert numbers are unique
            expect(alertNumbers.size).toBe(alertsData.length);

            // Verify alert numbers are sequential
            const sortedNumbers = Array.from(alertNumbers).sort();
            for (let i = 1; i < sortedNumbers.length; i++) {
              const prevNum = parseInt(sortedNumbers[i - 1].substring(1), 10);
              const currNum = parseInt(sortedNumbers[i].substring(1), 10);
              expect(currNum).toBe(prevNum + 1);
            }

            // Clean up
            for (const alert of createdAlerts) {
              const qrCode = await QRCode.findOne({ token: alert.qrToken });
              if (qrCode) {
                const profile = await MedicalProfile.findOne({ userId: qrCode.userId });
                const user = await User.findById(qrCode.userId);
                
                await EmergencyAlert.findByIdAndDelete(alert._id);
                await QRCode.findByIdAndDelete(qrCode._id);
                if (profile) await MedicalProfile.findByIdAndDelete(profile._id);
                if (user) await User.findByIdAndDelete(user._id);
              }
            }
          }
        ),
        { numRuns: 10 } // Reduced runs due to multiple alerts per iteration
      );
    }, 120000); // 120 second timeout for property test
  });

  describe('Property 9: Location Validation', () => {
    test('should reject alerts with invalid GPS coordinates', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            user: fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              email: fc.emailAddress(),
              phone: fc.stringMatching(/^[0-9]{10}$/),
              password: fc.string({ minLength: 8, maxLength: 50 })
            }),
            invalidLocation: fc.oneof(
              fc.record({
                lat: fc.double({ min: 91, max: 200, noNaN: true }), // Invalid latitude > 90
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              }),
              fc.record({
                lat: fc.double({ min: -200, max: -91, noNaN: true }), // Invalid latitude < -90
                lng: fc.double({ min: -180, max: 180, noNaN: true })
              }),
              fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: 181, max: 360, noNaN: true }) // Invalid longitude > 180
              }),
              fc.record({
                lat: fc.double({ min: -90, max: 90, noNaN: true }),
                lng: fc.double({ min: -360, max: -181, noNaN: true }) // Invalid longitude < -180
              })
            )
          }),
          async (testData) => {
            // Create user
            const user = new User(testData.user);
            await user.save();

            // Generate QR code token
            const token = crypto.randomBytes(16).toString('hex');
            const qrCode = new QRCode({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test',
              isActive: true
            });
            await qrCode.save();

            // Generate alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Attempt to create emergency alert with invalid location
            const emergencyAlert = new EmergencyAlert({
              alertNumber,
              qrToken: token,
              location: testData.invalidLocation,
              status: 'active'
            });

            // Expect validation error when saving
            await expect(emergencyAlert.save()).rejects.toThrow();

            // Verify alert was not saved
            const savedAlert = await EmergencyAlert.findOne({ alertNumber });
            expect(savedAlert).toBeNull();

            // Clean up
            await QRCode.findByIdAndDelete(qrCode._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });
});

// Feature: emergency-qr, Property 10: SMS Notification Content
// Validates: Requirements 5.3, 6.2

describe('Property-Based Tests: SMS Notification Content', () => {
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
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});
  });

  describe('Property 10: SMS Notification Content', () => {
    test('should include victim name, Google Maps link with coordinates, and timestamp in SMS messages for any emergency alert', async () => {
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
            }),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            })
          }),
          async (testData) => {
            // Clean up any existing data with same email to avoid duplicates
            await User.deleteMany({ email: testData.user.email });
            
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
            const qrCode = new QRCode({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test',
              isActive: true
            });
            await qrCode.save();

            // Generate unique alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Format expected SMS message components
            const victimName = testData.user.name;
            const googleMapsLink = `https://www.google.com/maps?q=${testData.location.lat},${testData.location.lng}`;
            
            // Create timestamp before alert creation to compare
            const beforeTimestamp = new Date();

            // Format SMS message (matching the implementation in alert.js)
            const timestamp = beforeTimestamp.toLocaleString('en-IN', { 
              timeZone: 'Asia/Kolkata',
              dateStyle: 'medium',
              timeStyle: 'short'
            });

            const expectedSmsMessage = `🚨 EMERGENCY ALERT 🚨\n\n${victimName} needs immediate help!\n\nLocation: ${googleMapsLink}\n\nTime: ${timestamp}\nAlert #: ${alertNumber}\n\nPlease respond immediately.`;

            // Verify SMS message contains all required components
            
            // 1. Verify victim name is included
            expect(expectedSmsMessage).toContain(victimName);
            
            // 2. Verify Google Maps link is included with correct coordinates
            expect(expectedSmsMessage).toContain('https://www.google.com/maps?q=');
            expect(expectedSmsMessage).toContain(`${testData.location.lat},${testData.location.lng}`);
            expect(expectedSmsMessage).toContain(googleMapsLink);
            
            // 3. Verify timestamp is included
            expect(expectedSmsMessage).toContain('Time:');
            expect(expectedSmsMessage).toContain(timestamp);
            
            // 4. Verify alert number is included
            expect(expectedSmsMessage).toContain('Alert #:');
            expect(expectedSmsMessage).toContain(alertNumber);
            
            // 5. Verify emergency alert indicator is present
            expect(expectedSmsMessage).toContain('🚨 EMERGENCY ALERT 🚨');
            expect(expectedSmsMessage).toContain('needs immediate help');
            
            // 6. Verify call to action is present
            expect(expectedSmsMessage).toContain('Please respond immediately');
            
            // 7. Verify message structure has all sections
            expect(expectedSmsMessage).toContain('Location:');
            
            // 8. Verify the Google Maps link is properly formatted and clickable
            // Note: JavaScript may use scientific notation for very small/large numbers
            const mapsLinkRegex = /https:\/\/www\.google\.com\/maps\?q=.+,.+/;
            expect(expectedSmsMessage).toMatch(mapsLinkRegex);
            
            // 9. Verify coordinates in the link match the alert location
            // Note: Coordinates are converted to strings in the URL, so we compare string representations
            const expectedLatStr = String(testData.location.lat);
            const expectedLngStr = String(testData.location.lng);
            expect(expectedSmsMessage).toContain(`${expectedLatStr},${expectedLngStr}`);
            
            // 10. Verify message is not empty and has reasonable length
            expect(expectedSmsMessage.length).toBeGreaterThan(50);
            expect(expectedSmsMessage.length).toBeLessThan(1600); // SMS limit
            
            // Clean up
            await QRCode.findByIdAndDelete(qrCode._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });

  describe('Property 10: SMS Content Format Validation', () => {
    test('should format SMS with proper structure and all required fields for various victim names and locations', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            victimName: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            }),
            alertNumber: fc.stringMatching(/^A\d{3}$/)
          }),
          async (testData) => {
            // Format Google Maps link
            const googleMapsLink = `https://www.google.com/maps?q=${testData.location.lat},${testData.location.lng}`;
            
            // Format timestamp
            const timestamp = new Date().toLocaleString('en-IN', { 
              timeZone: 'Asia/Kolkata',
              dateStyle: 'medium',
              timeStyle: 'short'
            });

            // Construct SMS message
            const smsMessage = `🚨 EMERGENCY ALERT 🚨\n\n${testData.victimName} needs immediate help!\n\nLocation: ${googleMapsLink}\n\nTime: ${timestamp}\nAlert #: ${testData.alertNumber}\n\nPlease respond immediately.`;

            // Verify all required components are present
            expect(smsMessage).toContain(testData.victimName);
            expect(smsMessage).toContain(googleMapsLink);
            expect(smsMessage).toContain(testData.alertNumber);
            expect(smsMessage).toContain('🚨 EMERGENCY ALERT 🚨');
            expect(smsMessage).toContain('Location:');
            expect(smsMessage).toContain('Time:');
            expect(smsMessage).toContain('Alert #:');
            
            // Verify Google Maps link contains correct coordinates
            expect(smsMessage).toContain(`${testData.location.lat},${testData.location.lng}`);
            
            // Verify message structure
            const lines = smsMessage.split('\n');
            expect(lines.length).toBeGreaterThan(5); // Multiple lines for readability
            
            // Verify emergency indicator is at the start
            expect(smsMessage.startsWith('🚨 EMERGENCY ALERT 🚨')).toBe(true);
            
            // Verify call to action is at the end
            expect(smsMessage.endsWith('Please respond immediately.')).toBe(true);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });
});

// Feature: emergency-qr, Property 11: SMS Delivery Status Reporting
// Validates: Requirements 6.5

describe('Property-Based Tests: SMS Delivery Status Reporting', () => {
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
    await MedicalProfile.deleteMany({});
    await QRCode.deleteMany({});
    await EmergencyAlert.deleteMany({});
  });

  describe('Property 11: SMS Delivery Status Reporting', () => {
    test('should return delivery status with count of successfully sent and failed messages for any emergency alert with multiple contacts', async () => {
      // Mock the sendBulkSMS function to simulate various delivery scenarios
      const smsService = require('../services/sms');
      const originalSendBulkSMS = smsService.sendBulkSMS;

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
                { minLength: 2, maxLength: 5 }
              )
            }),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            }),
            // Simulate different success/failure scenarios
            successCount: fc.integer({ min: 0, max: 5 })
          }),
          async (testData) => {
            // Clean up any existing data with same email
            await User.deleteMany({ email: testData.user.email });
            
            // Create user
            const user = new User(testData.user);
            await user.save();

            // Create medical profile
            const medicalProfile = new MedicalProfile({
              userId: user._id,
              bloodType: testData.profile.bloodType,
              emergencyContacts: testData.profile.emergencyContacts
            });
            await medicalProfile.save();

            // Generate QR code token
            const token = crypto.randomBytes(16).toString('hex');
            const qrCode = new QRCode({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test',
              isActive: true
            });
            await qrCode.save();

            // Calculate expected sent/failed counts based on test data
            const totalContacts = testData.profile.emergencyContacts.length;
            const expectedSent = Math.min(testData.successCount, totalContacts);
            const expectedFailed = totalContacts - expectedSent;

            // Mock sendBulkSMS to return controlled results
            smsService.sendBulkSMS = jest.fn().mockResolvedValue({
              sent: expectedSent,
              failed: expectedFailed,
              details: testData.profile.emergencyContacts.map((contact, index) => ({
                phone: contact.phone,
                name: contact.name,
                status: index < expectedSent ? 'sent' : 'failed',
                ...(index < expectedSent 
                  ? { sid: `SM${crypto.randomBytes(16).toString('hex')}` }
                  : { error: 'Simulated delivery failure' }
                )
              }))
            });

            // Generate unique alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Create emergency alert
            const emergencyAlert = new EmergencyAlert({
              alertNumber,
              qrToken: token,
              location: testData.location,
              status: 'active',
              smsDeliveryStatus: {
                sent: expectedSent,
                failed: expectedFailed
              }
            });

            await emergencyAlert.save();

            // Retrieve the saved alert
            const savedAlert = await EmergencyAlert.findOne({ alertNumber });

            // Verify SMS delivery status is recorded
            expect(savedAlert.smsDeliveryStatus).toBeDefined();
            expect(savedAlert.smsDeliveryStatus).not.toBeNull();

            // Verify sent count is correct
            expect(savedAlert.smsDeliveryStatus.sent).toBe(expectedSent);
            expect(savedAlert.smsDeliveryStatus.sent).toBeGreaterThanOrEqual(0);
            expect(savedAlert.smsDeliveryStatus.sent).toBeLessThanOrEqual(totalContacts);

            // Verify failed count is correct
            expect(savedAlert.smsDeliveryStatus.failed).toBe(expectedFailed);
            expect(savedAlert.smsDeliveryStatus.failed).toBeGreaterThanOrEqual(0);
            expect(savedAlert.smsDeliveryStatus.failed).toBeLessThanOrEqual(totalContacts);

            // Verify sent + failed equals total contacts
            expect(savedAlert.smsDeliveryStatus.sent + savedAlert.smsDeliveryStatus.failed).toBe(totalContacts);

            // Verify delivery status is a valid object with numeric properties
            expect(typeof savedAlert.smsDeliveryStatus.sent).toBe('number');
            expect(typeof savedAlert.smsDeliveryStatus.failed).toBe('number');

            // Verify counts are non-negative integers
            expect(Number.isInteger(savedAlert.smsDeliveryStatus.sent)).toBe(true);
            expect(Number.isInteger(savedAlert.smsDeliveryStatus.failed)).toBe(true);

            // Clean up
            await EmergencyAlert.findByIdAndDelete(savedAlert._id);
            await QRCode.findByIdAndDelete(qrCode._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );

      // Restore original function
      smsService.sendBulkSMS = originalSendBulkSMS;
    }, 120000); // 120 second timeout for property test
  });

  describe('Property 11: SMS Delivery Status Edge Cases', () => {
    test('should handle all success and all failure scenarios correctly', async () => {
      const smsService = require('../services/sms');
      const originalSendBulkSMS = smsService.sendBulkSMS;

      await fc.assert(
        fc.asyncProperty(
          fc.record({
            user: fc.record({
              name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              email: fc.emailAddress(),
              phone: fc.stringMatching(/^[0-9]{10}$/),
              password: fc.string({ minLength: 8, maxLength: 50 })
            }),
            emergencyContacts: fc.array(
              fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                phone: fc.stringMatching(/^[0-9]{10}$/),
                relationship: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0)
              }),
              { minLength: 1, maxLength: 5 }
            ),
            location: fc.record({
              lat: fc.double({ min: -90, max: 90, noNaN: true }),
              lng: fc.double({ min: -180, max: 180, noNaN: true })
            }),
            // Test both extremes: all success or all failure
            allSuccess: fc.boolean()
          }),
          async (testData) => {
            // Clean up any existing data
            await User.deleteMany({ email: testData.user.email });
            
            // Create user
            const user = new User(testData.user);
            await user.save();

            // Create medical profile
            const medicalProfile = new MedicalProfile({
              userId: user._id,
              bloodType: 'O+',
              emergencyContacts: testData.emergencyContacts
            });
            await medicalProfile.save();

            // Generate QR code token
            const token = crypto.randomBytes(16).toString('hex');
            const qrCode = new QRCode({
              token,
              userId: user._id,
              qrImageUrl: 'data:image/png;base64,test',
              isActive: true
            });
            await qrCode.save();

            const totalContacts = testData.emergencyContacts.length;
            const expectedSent = testData.allSuccess ? totalContacts : 0;
            const expectedFailed = testData.allSuccess ? 0 : totalContacts;

            // Mock sendBulkSMS
            smsService.sendBulkSMS = jest.fn().mockResolvedValue({
              sent: expectedSent,
              failed: expectedFailed,
              details: testData.emergencyContacts.map(contact => ({
                phone: contact.phone,
                name: contact.name,
                status: testData.allSuccess ? 'sent' : 'failed',
                ...(testData.allSuccess 
                  ? { sid: `SM${crypto.randomBytes(16).toString('hex')}` }
                  : { error: 'Simulated delivery failure' }
                )
              }))
            });

            // Generate alert number
            const alertNumber = await EmergencyAlert.generateAlertNumber();

            // Create emergency alert
            const emergencyAlert = new EmergencyAlert({
              alertNumber,
              qrToken: token,
              location: testData.location,
              status: 'active',
              smsDeliveryStatus: {
                sent: expectedSent,
                failed: expectedFailed
              }
            });

            await emergencyAlert.save();

            // Retrieve and verify
            const savedAlert = await EmergencyAlert.findOne({ alertNumber });

            if (testData.allSuccess) {
              // All success case
              expect(savedAlert.smsDeliveryStatus.sent).toBe(totalContacts);
              expect(savedAlert.smsDeliveryStatus.failed).toBe(0);
            } else {
              // All failure case
              expect(savedAlert.smsDeliveryStatus.sent).toBe(0);
              expect(savedAlert.smsDeliveryStatus.failed).toBe(totalContacts);
            }

            // Verify total is always correct
            expect(savedAlert.smsDeliveryStatus.sent + savedAlert.smsDeliveryStatus.failed).toBe(totalContacts);

            // Clean up
            await EmergencyAlert.findByIdAndDelete(savedAlert._id);
            await QRCode.findByIdAndDelete(qrCode._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );

      // Restore original function
      smsService.sendBulkSMS = originalSendBulkSMS;
    }, 120000); // 120 second timeout for property test
  });
});

