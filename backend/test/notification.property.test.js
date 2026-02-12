const fc = require('fast-check');
const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const { notifyAuthorities } = require('../services/notification');

// Feature: emergency-photo-capture, Property 6: Report Transmission to Authorities
// Validates: Requirements 3.3

describe('Notification Service - Property-Based Tests', () => {
  let testUserId;
  let testProfileId;

  beforeAll(async () => {
    // Connect to test database
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/emergency-qr-test', {
        useNewUrlParser: true,
        useUnifiedTopology: true
      });
    }

    // Set up test environment variable for authority phone
    process.env.EMERGENCY_AUTHORITY_PHONE = '+1234567890';

    // Create test user and profile
    const testUser = new User({
      name: 'Test User',
      email: 'test-notification@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });
    await testUser.save();
    testUserId = testUser._id;

    const testProfile = new MedicalProfile({
      userId: testUserId,
      bloodType: 'O+',
      allergies: ['Peanuts'],
      medications: ['Aspirin'],
      conditions: ['Diabetes'],
      emergencyContacts: [{
        name: 'Emergency Contact',
        relationship: 'Friend',
        phone: '9876543211'
      }]
    });
    await testProfile.save();
    testProfileId = testProfile._id;
  });

  afterAll(async () => {
    // Clean up test data
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({ userId: testUserId });
    await User.deleteMany({ _id: testUserId });
    await mongoose.connection.close();
  });

  afterEach(async () => {
    // Clean up incident reports after each test
    await IncidentReport.deleteMany({});
  });

  // Arbitraries for generating test data
  const gpsCoordinatesArb = fc.record({
    longitude: fc.double({ min: -180, max: 180, noNaN: true }),
    latitude: fc.double({ min: -90, max: 90, noNaN: true }),
    accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
  });

  const capturedPhotoArb = fc.record({
    imageData: fc.string({ minLength: 100, maxLength: 500 }), // Simulated base64
    captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
    format: fc.constantFrom('image/jpeg', 'image/png'),
    size: fc.integer({ min: 1000, max: 10000000 }),
    source: fc.constant('camera')
  });

  const qrCodeIdArb = fc.string({ minLength: 10, maxLength: 50 });

  // Property 6: Report Transmission to Authorities
  // For any finalized incident report, the system should securely transmit the report
  // to emergency authorities and record the transmission status.
  test('Property 6: Report Transmission to Authorities - should transmit report and record status', async () => {
    await fc.assert(
      fc.asyncProperty(
        capturedPhotoArb,
        gpsCoordinatesArb,
        qrCodeIdArb,
        async (photo, gps, qrCodeId) => {
          // Create incident report
          const report = new IncidentReport({
            userId: testUserId,
            qrCodeId,
            photo: {
              imageData: photo.imageData,
              captureTimestamp: photo.captureTimestamp,
              format: photo.format,
              size: photo.size,
              source: photo.source
            },
            location: {
              type: 'Point',
              coordinates: [gps.longitude, gps.latitude],
              accuracy: gps.accuracy
            },
            vehicleProfile: testProfileId
          });

          await report.save();

          // Verify initial notification status is false
          expect(report.notifications.authorities.sent).toBe(false);
          expect(report.notifications.authorities.sentAt).toBeUndefined();

          // Call notifyAuthorities
          const result = await notifyAuthorities(report);

          // Reload report from database to verify persistence
          const updatedReport = await IncidentReport.findById(report._id);

          // Property: The system should transmit the report to authorities
          // and record the transmission status
          
          // Verify transmission was attempted (result should be boolean)
          expect(typeof result).toBe('boolean');

          // Verify notification status is recorded in the database
          expect(updatedReport.notifications.authorities).toBeDefined();
          expect(typeof updatedReport.notifications.authorities.sent).toBe('boolean');

          // If transmission succeeded, verify success indicators
          if (result === true) {
            expect(updatedReport.notifications.authorities.sent).toBe(true);
            expect(updatedReport.notifications.authorities.sentAt).toBeDefined();
            expect(updatedReport.notifications.authorities.sentAt).toBeInstanceOf(Date);
            expect(updatedReport.notifications.authorities.error).toBeUndefined();
          }

          // If transmission failed, verify failure is recorded
          if (result === false) {
            expect(updatedReport.notifications.authorities.sent).toBe(false);
            expect(updatedReport.notifications.authorities.error).toBeDefined();
            expect(typeof updatedReport.notifications.authorities.error).toBe('string');
          }

          // Verify the report was persisted with notification status
          expect(updatedReport._id.toString()).toBe(report._id.toString());
        }
      ),
      { numRuns: 10 }
    );
  });

  // Property 7: Report Transmission to All Contacts
  // For any finalized incident report, the system should securely transmit the report
  // to all registered emergency contacts and record the transmission status for each contact.
  test('Property 7: Report Transmission to All Contacts - should transmit to all contacts and record status', async () => {
    const { notifyContacts } = require('../services/notification');

    // Arbitrary for generating emergency contacts
    const emergencyContactArb = fc.record({
      name: fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
      relationship: fc.constantFrom('Spouse', 'Parent', 'Sibling', 'Friend', 'Other'),
      phone: fc.integer({ min: 1000000000, max: 9999999999 }).map(n => n.toString())
    });

    const emergencyContactsArb = fc.array(emergencyContactArb, { minLength: 1, maxLength: 5 });

    await fc.assert(
      fc.asyncProperty(
        capturedPhotoArb,
        gpsCoordinatesArb,
        qrCodeIdArb,
        emergencyContactsArb,
        async (photo, gps, qrCodeId, contacts) => {
          // Update test profile with generated emergency contacts
          const profile = await MedicalProfile.findById(testProfileId);
          profile.emergencyContacts = contacts;
          await profile.save();

          // Create incident report
          const report = new IncidentReport({
            userId: testUserId,
            qrCodeId,
            photo: {
              imageData: photo.imageData,
              captureTimestamp: photo.captureTimestamp,
              format: photo.format,
              size: photo.size,
              source: photo.source
            },
            location: {
              type: 'Point',
              coordinates: [gps.longitude, gps.latitude],
              accuracy: gps.accuracy
            },
            vehicleProfile: testProfileId
          });

          await report.save();

          // Verify initial notification status for contacts is empty
          expect(report.notifications.contacts).toEqual([]);

          // Call notifyContacts
          const results = await notifyContacts(report, profile.emergencyContacts);

          // Reload report from database to verify persistence
          const updatedReport = await IncidentReport.findById(report._id);

          // Property: The system should transmit the report to all registered
          // emergency contacts and record the transmission status for each contact

          // Verify results array has same length as contacts
          expect(results).toBeDefined();
          expect(Array.isArray(results)).toBe(true);
          expect(results.length).toBe(contacts.length);

          // Verify notification status is recorded in the database for all contacts
          expect(updatedReport.notifications.contacts).toBeDefined();
          expect(Array.isArray(updatedReport.notifications.contacts)).toBe(true);
          expect(updatedReport.notifications.contacts.length).toBe(contacts.length);

          // Verify each contact has a corresponding notification record
          for (let i = 0; i < contacts.length; i++) {
            const result = results[i];
            const notificationRecord = updatedReport.notifications.contacts[i];

            // Verify result structure
            expect(result).toBeDefined();
            expect(result.contactId).toBeDefined();
            expect(typeof result.success).toBe('boolean');

            // Verify notification record structure
            expect(notificationRecord).toBeDefined();
            expect(notificationRecord.contactId).toBeDefined();
            expect(notificationRecord.contactName).toBe(contacts[i].name);
            expect(typeof notificationRecord.sent).toBe('boolean');

            // If transmission succeeded, verify success indicators
            if (result.success === true) {
              expect(notificationRecord.sent).toBe(true);
              expect(notificationRecord.sentAt).toBeDefined();
              expect(notificationRecord.sentAt).toBeInstanceOf(Date);
              expect(notificationRecord.error).toBeUndefined();
            }

            // If transmission failed, verify failure is recorded
            if (result.success === false) {
              expect(notificationRecord.sent).toBe(false);
              expect(notificationRecord.error).toBeDefined();
              expect(typeof notificationRecord.error).toBe('string');
            }
          }

          // Verify the report was persisted with all notification statuses
          expect(updatedReport._id.toString()).toBe(report._id.toString());
        }
      ),
      { numRuns: 10 }
    );
  });

  // Property 8: Transmission Retry on Failure
  // For any incident report where transmission to authorities or contacts fails,
  // the system should attempt to retry the transmission and update the user with the current status.
  test('Property 8: Transmission Retry on Failure - should retry failed transmissions', async () => {
    const notificationService = require('../services/notification');
    const { retryFailedNotification } = notificationService;

    // Mock the sleep function to avoid actual delays during testing
    jest.spyOn(global, 'setTimeout').mockImplementation((callback) => {
      callback();
      return {};
    });

    await fc.assert(
      fc.asyncProperty(
        capturedPhotoArb,
        gpsCoordinatesArb,
        qrCodeIdArb,
        fc.constantFrom('authorities', 'contact'),
        async (photo, gps, qrCodeId, recipientType) => {
          // Create a profile with emergency contacts for contact retry tests
          const profile = await MedicalProfile.findById(testProfileId);
          if (profile.emergencyContacts.length === 0) {
            profile.emergencyContacts = [{
              name: 'Test Contact',
              relationship: 'Friend',
              phone: '9876543211'
            }];
            await profile.save();
          }

          // Create incident report with failed notification status
          const report = new IncidentReport({
            userId: testUserId,
            qrCodeId,
            photo: {
              imageData: photo.imageData,
              captureTimestamp: photo.captureTimestamp,
              format: photo.format,
              size: photo.size,
              source: photo.source
            },
            location: {
              type: 'Point',
              coordinates: [gps.longitude, gps.latitude],
              accuracy: gps.accuracy
            },
            vehicleProfile: testProfileId
          });

          // Set initial failed notification status
          if (recipientType === 'authorities') {
            report.notifications.authorities.sent = false;
            report.notifications.authorities.error = 'Initial transmission failed';
          } else {
            report.notifications.contacts = [{
              contactId: profile.emergencyContacts[0]._id,
              contactName: profile.emergencyContacts[0].name,
              sent: false,
              error: 'Initial transmission failed'
            }];
          }

          await report.save();

          // Determine recipient identifier
          const recipient = recipientType === 'authorities' 
            ? 'authorities' 
            : profile.emergencyContacts[0]._id.toString();

          // Verify initial failed status
          const initialReport = await IncidentReport.findById(report._id);
          if (recipientType === 'authorities') {
            expect(initialReport.notifications.authorities.sent).toBe(false);
            expect(initialReport.notifications.authorities.error).toBeDefined();
          } else {
            expect(initialReport.notifications.contacts[0].sent).toBe(false);
            expect(initialReport.notifications.contacts[0].error).toBeDefined();
          }

          // Call retryFailedNotification
          const retryResult = await retryFailedNotification(report._id.toString(), recipient, 1);

          // Reload report from database to verify status update
          const updatedReport = await IncidentReport.findById(report._id);

          // Property: The system should attempt to retry the transmission
          // and update the status

          // Verify retry was attempted (result should be boolean)
          expect(typeof retryResult).toBe('boolean');

          // Verify notification status was updated in the database
          if (recipientType === 'authorities') {
            expect(updatedReport.notifications.authorities).toBeDefined();
            expect(typeof updatedReport.notifications.authorities.sent).toBe('boolean');

            // If retry succeeded, verify success indicators
            if (retryResult === true) {
              expect(updatedReport.notifications.authorities.sent).toBe(true);
              expect(updatedReport.notifications.authorities.sentAt).toBeDefined();
              expect(updatedReport.notifications.authorities.sentAt).toBeInstanceOf(Date);
              // Error should be cleared on success
              expect(updatedReport.notifications.authorities.error).toBeUndefined();
            }

            // If retry failed, verify failure is still recorded
            if (retryResult === false) {
              expect(updatedReport.notifications.authorities.sent).toBe(false);
              expect(updatedReport.notifications.authorities.error).toBeDefined();
            }
          } else {
            expect(updatedReport.notifications.contacts).toBeDefined();
            expect(updatedReport.notifications.contacts.length).toBeGreaterThan(0);

            const contactNotification = updatedReport.notifications.contacts.find(
              c => c.contactId.toString() === recipient
            );
            expect(contactNotification).toBeDefined();
            expect(typeof contactNotification.sent).toBe('boolean');

            // If retry succeeded, verify success indicators
            if (retryResult === true) {
              expect(contactNotification.sent).toBe(true);
              expect(contactNotification.sentAt).toBeDefined();
              expect(contactNotification.sentAt).toBeInstanceOf(Date);
              // Error should be cleared on success
              expect(contactNotification.error).toBeUndefined();
            }

            // If retry failed, verify failure is still recorded
            if (retryResult === false) {
              expect(contactNotification.sent).toBe(false);
              expect(contactNotification.error).toBeDefined();
            }
          }

          // Verify the report was persisted with updated notification status
          expect(updatedReport._id.toString()).toBe(report._id.toString());
          expect(updatedReport.updatedAt).toBeDefined();
          expect(updatedReport.updatedAt.getTime()).toBeGreaterThanOrEqual(initialReport.updatedAt.getTime());
        }
      ),
      { numRuns: 10 } // Increased from 10 since we're mocking delays
    );

    // Restore setTimeout
    jest.restoreAllMocks();
  }, 30000); // Reduced timeout since delays are mocked
});

