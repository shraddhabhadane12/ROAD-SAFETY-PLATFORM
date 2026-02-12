const fc = require('fast-check');
const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');

// Feature: emergency-photo-capture, Property 3: Complete Metadata Attachment
// Feature: emergency-photo-capture, Property 5: Vehicle Profile Attachment
// Validates: Requirements 2.1, 2.2, 2.3, 2.4, 3.1, 3.2

describe('IncidentReport Model - Property-Based Tests', () => {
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

    // Create test user and profile
    const testUser = new User({
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'hashedpassword123'
    });
    await testUser.save();
    testUserId = testUser._id;

    const testProfile = new MedicalProfile({
      userId: testUserId,
      bloodType: 'O+',
      allergies: [],
      medications: [],
      conditions: [],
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
    source: fc.constant('camera') // Always camera for valid reports
  });

  const qrCodeIdArb = fc.string({ minLength: 10, maxLength: 50 });

  // Property 3: Complete Metadata Attachment
  // For any live photo captured, the system should automatically attach GPS coordinates,
  // timestamp (Unix milliseconds), and date (ISO 8601 format), and all three metadata
  // fields should be present in the resulting incident report.
  test('Property 3: Complete Metadata Attachment - All metadata fields present in report', async () => {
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

          // Verify all metadata is present
          expect(report.photo.captureTimestamp).toBeDefined();
          expect(report.photo.captureTimestamp).toBeInstanceOf(Date);
          
          expect(report.location.coordinates).toBeDefined();
          expect(report.location.coordinates).toHaveLength(2);
          expect(report.location.coordinates[0]).toBeGreaterThanOrEqual(-180);
          expect(report.location.coordinates[0]).toBeLessThanOrEqual(180);
          expect(report.location.coordinates[1]).toBeGreaterThanOrEqual(-90);
          expect(report.location.coordinates[1]).toBeLessThanOrEqual(90);
          
          expect(report.location.accuracy).toBeDefined();
          expect(typeof report.location.accuracy).toBe('number');
          
          // Verify createdAt (ISO 8601 date) is automatically added by timestamps
          expect(report.createdAt).toBeDefined();
          expect(report.createdAt).toBeInstanceOf(Date);
        }
      ),
      { numRuns: 10 }
    );
  });

  // Property 5: Vehicle Profile Attachment
  // For any incident report created, the system should include a reference to
  // the user's vehicle emergency profile.
  test('Property 5: Vehicle Profile Attachment - Report includes vehicle profile reference', async () => {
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

          // Verify vehicle profile is attached
          expect(report.vehicleProfile).toBeDefined();
          expect(report.vehicleProfile.toString()).toBe(testProfileId.toString());
          
          // Verify we can populate the profile
          const populatedReport = await IncidentReport.findById(report._id)
            .populate('vehicleProfile');
          
          expect(populatedReport.vehicleProfile).toBeDefined();
          expect(populatedReport.vehicleProfile._id.toString()).toBe(testProfileId.toString());
        }
      ),
      { numRuns: 10 }
    );
  });

  // Additional property: GPS coordinates validation
  test('Property: GPS coordinates must be within valid ranges', async () => {
    await fc.assert(
      fc.asyncProperty(
        capturedPhotoArb,
        fc.record({
          longitude: fc.double({ min: -180, max: 180, noNaN: true }),
          latitude: fc.double({ min: -90, max: 90, noNaN: true }),
          accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
        }),
        qrCodeIdArb,
        async (photo, gps, qrCodeId) => {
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

          // Should save successfully with valid coordinates
          await expect(report.save()).resolves.toBeDefined();
          
          // Verify coordinates are preserved correctly
          expect(report.location.coordinates[0]).toBeCloseTo(gps.longitude, 5);
          expect(report.location.coordinates[1]).toBeCloseTo(gps.latitude, 5);
        }
      ),
      { numRuns: 10 }
    );
  });

  // Property: Photo source must be 'camera' for valid reports
  test('Property: Photo source validation', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          imageData: fc.string({ minLength: 100, maxLength: 500 }),
          captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
          format: fc.constantFrom('image/jpeg', 'image/png'),
          size: fc.integer({ min: 1000, max: 10000000 }),
          source: fc.constantFrom('camera', 'gallery')
        }),
        gpsCoordinatesArb,
        qrCodeIdArb,
        async (photo, gps, qrCodeId) => {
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

          // Should save successfully (validation happens at service layer)
          await expect(report.save()).resolves.toBeDefined();
          
          // Verify source is preserved
          expect(report.photo.source).toBe(photo.source);
        }
      ),
      { numRuns: 10 }
    );
  });

  // Property 9: Privacy Data Minimization
  // For any incident report, the collected data should contain only the scene photo,
  // GPS coordinates, timestamp, date, and vehicle profile reference, with no additional
  // personal data unrelated to the emergency.
  // Feature: emergency-photo-capture, Property 9: Privacy Data Minimization
  // Validates: Requirements 4.1, 4.2
  test('Property 9: Privacy Data Minimization - Report contains only required emergency data', async () => {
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

          // Convert to plain object to inspect all fields
          const reportObj = report.toObject();

          // Define the ONLY allowed fields for privacy data minimization
          const allowedFields = new Set([
            '_id',           // MongoDB ID (system field)
            'userId',        // Reference to user (required for report ownership)
            'qrCodeId',      // QR code identifier (incident context)
            'photo',         // Scene photo (required emergency data)
            'location',      // GPS coordinates (required emergency data)
            'vehicleProfile', // Vehicle/medical profile reference (required emergency data)
            'status',        // Report status (system field)
            'notifications', // Notification tracking (system field)
            'createdAt',     // Timestamp/date (required emergency data)
            'updatedAt',     // System timestamp (system field)
            '__v'            // MongoDB version key (system field)
          ]);

          // Verify only allowed fields are present at top level
          const reportFields = Object.keys(reportObj);
          for (const field of reportFields) {
            expect(allowedFields.has(field)).toBe(true);
          }

          // Verify photo object contains only required fields
          const allowedPhotoFields = new Set([
            'imageData',        // Scene photo data
            'captureTimestamp', // Timestamp (required)
            'format',           // Image format (technical metadata)
            'size',             // Image size (technical metadata)
            'source',           // Source validation (technical metadata)
            '_id'               // MongoDB subdocument ID (system field)
          ]);

          const photoFields = Object.keys(reportObj.photo);
          for (const field of photoFields) {
            expect(allowedPhotoFields.has(field)).toBe(true);
          }

          // Verify location object contains only required fields
          const allowedLocationFields = new Set([
            'type',        // GeoJSON type
            'coordinates', // GPS coordinates (required)
            'accuracy',    // GPS accuracy (required)
            '_id'          // MongoDB subdocument ID (system field)
          ]);

          const locationFields = Object.keys(reportObj.location);
          for (const field of locationFields) {
            expect(allowedLocationFields.has(field)).toBe(true);
          }

          // Verify no personal data fields are present
          const forbiddenFields = [
            'name', 'email', 'phone', 'address', 'ssn', 'dob',
            'personalInfo', 'userData', 'profile', 'preferences',
            'history', 'browsing', 'device', 'ip', 'cookies'
          ];

          for (const field of forbiddenFields) {
            expect(reportObj[field]).toBeUndefined();
            expect(reportObj.photo[field]).toBeUndefined();
            expect(reportObj.location[field]).toBeUndefined();
          }

          // Verify required emergency data IS present
          expect(reportObj.photo.imageData).toBeDefined();
          expect(reportObj.location.coordinates).toBeDefined();
          expect(reportObj.photo.captureTimestamp).toBeDefined();
          expect(reportObj.createdAt).toBeDefined();
          expect(reportObj.vehicleProfile).toBeDefined();
        }
      ),
      { numRuns: 10 }
    );
  });
});

