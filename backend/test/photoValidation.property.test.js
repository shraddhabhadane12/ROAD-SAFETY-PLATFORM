const fc = require('fast-check');
const {
  validatePhotoSource,
  validateMetadata,
  validateImageConstraints,
  validateGPSCoordinates,
  validatePhotoReport
} = require('../services/photoValidation');

// Feature: emergency-photo-capture, Property 4: Missing GPS Prevents Report Creation
// Validates: Requirements 2.5

describe('Photo Validation Service - Property-Based Tests', () => {
  // Arbitraries for generating test data
  const validGPSArb = fc.record({
    latitude: fc.double({ min: -90, max: 90, noNaN: true }),
    longitude: fc.double({ min: -180, max: 180, noNaN: true }),
    accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
  });

  const invalidGPSArb = fc.oneof(
    fc.constant(null),
    fc.constant(undefined),
    fc.record({
      latitude: fc.constant(null),
      longitude: fc.double({ min: -180, max: 180, noNaN: true }),
      accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
    }),
    fc.record({
      latitude: fc.double({ min: -90, max: 90, noNaN: true }),
      longitude: fc.constant(null),
      accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
    }),
    fc.record({
      latitude: fc.double({ min: -90, max: 90, noNaN: true }),
      longitude: fc.double({ min: -180, max: 180, noNaN: true }),
      accuracy: fc.constant(null)
    })
  );

  const validPhotoArb = fc.record({
    imageData: fc.string({ minLength: 100, maxLength: 500 }),
    captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
    format: fc.constantFrom('image/jpeg', 'image/png'),
    size: fc.integer({ min: 1000, max: 10000000 }),
    source: fc.constant('camera')
  });

  // Property 4: Missing GPS Prevents Report Creation
  test('Property 4: Missing GPS Prevents Report Creation', () => {
    fc.assert(
      fc.property(
        validPhotoArb,
        invalidGPSArb,
        (photo, gps) => {
          const result = validatePhotoReport(photo, gps);
          
          // Validation must fail when GPS is missing or incomplete
          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors.length).toBeGreaterThan(0);
          
          // Error message should mention GPS or coordinates
          const errorText = result.errors.join(' ').toLowerCase();
          expect(
            errorText.includes('gps') || 
            errorText.includes('coordinates') || 
            errorText.includes('latitude') || 
            errorText.includes('longitude') ||
            errorText.includes('accuracy')
          ).toBe(true);
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property: Valid GPS coordinates pass validation', () => {
    fc.assert(
      fc.property(
        validGPSArb,
        (gps) => {
          const result = validateGPSCoordinates(gps);
          expect(result.isValid).toBe(true);
          expect(result.errors).toHaveLength(0);
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property: Out-of-range coordinates fail validation', () => {
    const invalidRangeGPSArb = fc.oneof(
      fc.record({
        latitude: fc.oneof(
          fc.double({ min: -1000, max: -90.1 }),
          fc.double({ min: 90.1, max: 1000 })
        ),
        longitude: fc.double({ min: -180, max: 180, noNaN: true }),
        accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
      }),
      fc.record({
        latitude: fc.double({ min: -90, max: 90, noNaN: true }),
        longitude: fc.oneof(
          fc.double({ min: -1000, max: -180.1 }),
          fc.double({ min: 180.1, max: 1000 })
        ),
        accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
      })
    );

    fc.assert(
      fc.property(
        invalidRangeGPSArb,
        (gps) => {
          const result = validateGPSCoordinates(gps);
          expect(result.isValid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property: Valid photo with valid GPS passes validation', () => {
    fc.assert(
      fc.property(
        validPhotoArb,
        validGPSArb,
        (photo, gps) => {
          const result = validatePhotoReport(photo, gps);
          expect(result.isValid).toBe(true);
          expect(result.errors).toHaveLength(0);
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property: Camera source passes, gallery source fails', () => {
    fc.assert(
      fc.property(
        fc.record({
          imageData: fc.string({ minLength: 100, maxLength: 500 }),
          captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
          format: fc.constantFrom('image/jpeg', 'image/png'),
          size: fc.integer({ min: 1000, max: 10000000 }),
          source: fc.constantFrom('camera', 'gallery')
        }),
        (photo) => {
          const result = validatePhotoSource(photo);
          
          if (photo.source === 'camera') {
            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
          } else {
            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
            expect(result.errors.some(e => e.toLowerCase().includes('gallery'))).toBe(true);
          }
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property: Image size and format constraints', () => {
    const MAX_SIZE = 10 * 1024 * 1024;

    fc.assert(
      fc.property(
        fc.record({
          imageData: fc.string({ minLength: 1, maxLength: 500 }),
          captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
          format: fc.constantFrom('image/jpeg', 'image/png', 'image/gif', 'image/bmp'),
          size: fc.integer({ min: 1, max: 20 * 1024 * 1024 }),
          source: fc.constant('camera')
        }),
        (photo) => {
          const result = validateImageConstraints(photo);
          
          if (['image/jpeg', 'image/png'].includes(photo.format) && photo.size <= MAX_SIZE) {
            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
          } else {
            expect(result.isValid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
          }
        }
      ),
      { numRuns: 10 }
    );
  });

  test('Property: Metadata validation requires all fields', () => {
    fc.assert(
      fc.property(
        validPhotoArb,
        validGPSArb,
        (photo, gps) => {
          const result = validateMetadata(photo, gps);
          expect(result.isValid).toBe(true);
          expect(result.errors).toHaveLength(0);
        }
      ),
      { numRuns: 10 }
    );
  });

  // Feature: emergency-photo-capture, Property 11: Live Photo Required for Report
  // Validates: Requirements 5.1, 5.4
  test('Property 11: Live Photo Required for Report - should require validated live photo for any report creation attempt', () => {
    // Test with various invalid photo sources (not 'camera')
    const invalidSourceArbitrary = fc.record({
      imageData: fc.string({ minLength: 100, maxLength: 500 }),
      captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
      format: fc.constantFrom('image/jpeg', 'image/png'),
      size: fc.integer({ min: 1000, max: 10000000 }),
      source: fc.oneof(
        fc.constant('gallery'),
        fc.constant('upload'),
        fc.constant(''),
        fc.constant(null),
        fc.constant(undefined),
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => s !== 'camera')
      )
    });

    const validGPS = fc.record({
      latitude: fc.double({ min: -90, max: 90, noNaN: true }),
      longitude: fc.double({ min: -180, max: 180, noNaN: true }),
      accuracy: fc.double({ min: 0, max: 1000, noNaN: true })
    });

    // Property: Any report creation attempt without a validated live photo should be rejected
    fc.assert(
      fc.property(invalidSourceArbitrary, validGPS, (photo, gps) => {
        const result = validatePhotoReport(photo, gps);
        
        // The validation should fail
        expect(result.isValid).toBe(false);
        expect(result.errors).toBeDefined();
        expect(result.errors.length).toBeGreaterThan(0);
        
        // Should contain an error about photo source
        expect(result.errors.some(error => 
          error.toLowerCase().includes('camera') || 
          error.toLowerCase().includes('source') ||
          error.toLowerCase().includes('gallery')
        )).toBe(true);
      }),
      { numRuns: 10 }
    );

    // Test with valid camera source - should pass validation
    const validCameraPhotoArbitrary = fc.record({
      imageData: fc.string({ minLength: 100, maxLength: 500 }),
      captureTimestamp: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
      format: fc.constantFrom('image/jpeg', 'image/png'),
      size: fc.integer({ min: 1000, max: 10000000 }),
      source: fc.constant('camera')
    });

    fc.assert(
      fc.property(validCameraPhotoArbitrary, validGPS, (photo, gps) => {
        const result = validatePhotoReport(photo, gps);
        
        // With valid camera source and valid GPS, validation should pass
        expect(result.isValid).toBe(true);
        expect(result.errors.length).toBe(0);
      }),
      { numRuns: 10 }
    );
  });
});

