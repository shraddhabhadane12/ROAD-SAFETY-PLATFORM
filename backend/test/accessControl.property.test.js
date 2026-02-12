const fc = require('fast-check');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const app = require('../server');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const IncidentReport = require('../models/IncidentReport');

// Load environment variables
require('dotenv').config();

// Feature: emergency-photo-capture, Property 10: Access Control Enforcement
// Validates: Requirements 4.4

describe('Property-Based Tests: Access Control Enforcement', () => {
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
    await IncidentReport.deleteMany({});
    await MedicalProfile.deleteMany({});
    await User.deleteMany({});
  });

  // Helper function to generate JWT token
  const generateAuthToken = (userId, email, role = 'user') => {
    const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-development';
    return jwt.sign(
      { id: userId, email: email, role: role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
  };

  describe('Property 10: Access Control Enforcement', () => {
    test('should deny access to incident reports for any unauthorized user', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            // Report owner data
            ownerName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            ownerEmail: fc.emailAddress(),
            ownerPhone: fc.stringMatching(/^[0-9]{10}$/),
            ownerPassword: fc.string({ minLength: 8, maxLength: 50 }),
            
            // Unauthorized user data
            unauthorizedName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            unauthorizedEmail: fc.emailAddress(),
            unauthorizedPhone: fc.stringMatching(/^[0-9]{10}$/),
            unauthorizedPassword: fc.string({ minLength: 8, maxLength: 50 }),
            
            // Report data
            qrCodeId: fc.string({ minLength: 5, maxLength: 50 }),
            latitude: fc.double({ min: -90, max: 90 }),
            longitude: fc.double({ min: -180, max: 180 }),
            accuracy: fc.double({ min: 1, max: 100 })
          }).filter(data => 
            // Ensure owner and unauthorized user have different emails and phones
            data.ownerEmail !== data.unauthorizedEmail && 
            data.ownerPhone !== data.unauthorizedPhone
          ),
          async (testData) => {
            // Create report owner user
            const reportOwner = await User.create({
              name: testData.ownerName,
              email: testData.ownerEmail,
              phone: testData.ownerPhone,
              password: testData.ownerPassword
            });

            // Create unauthorized user (not owner, not authority, not emergency contact)
            const unauthorizedUser = await User.create({
              name: testData.unauthorizedName,
              email: testData.unauthorizedEmail,
              phone: testData.unauthorizedPhone,
              password: testData.unauthorizedPassword,
              role: 'user' // Regular user, not authority
            });

            // Create medical profile for report owner
            const medicalProfile = await MedicalProfile.create({
              userId: reportOwner._id,
              bloodType: 'O+',
              allergies: ['None'],
              medications: ['None'],
              emergencyContacts: [
                { 
                  name: 'Emergency Contact', 
                  phone: '1234567890', // Different from unauthorized user's phone
                  relationship: 'Friend' 
                }
              ]
            });

            // Create incident report
            const incidentReport = await IncidentReport.create({
              userId: reportOwner._id,
              qrCodeId: testData.qrCodeId,
              photo: {
                imageData: 'base64encodedimagedata',
                captureTimestamp: new Date(),
                format: 'image/jpeg',
                size: 2048,
                source: 'camera'
              },
              location: {
                type: 'Point',
                coordinates: [testData.longitude, testData.latitude],
                accuracy: testData.accuracy
              },
              vehicleProfile: medicalProfile._id,
              status: 'sent',
              notifications: {
                authorities: {
                  sent: true,
                  sentAt: new Date()
                },
                contacts: []
              }
            });

            // Generate auth token for unauthorized user
            const unauthorizedToken = generateAuthToken(
              unauthorizedUser._id.toString(), 
              unauthorizedUser.email,
              'user'
            );

            // Attempt to access report with unauthorized user token
            const response = await request(app)
              .get(`/api/emergency/report/${incidentReport._id}`)
              .set('Authorization', `Bearer ${unauthorizedToken}`);

            // Assertions: Access should be denied
            expect(response.status).toBe(403);
            expect(response.body.success).toBe(false);
            expect(response.body.error).toBeDefined();
            expect(response.body.error.code).toBe('FORBIDDEN');
            expect(response.body.error.message).toContain('do not have permission');

            // Verify report data is NOT returned
            expect(response.body.report).toBeUndefined();

            // Clean up
            await IncidentReport.findByIdAndDelete(incidentReport._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(reportOwner._id);
            await User.findByIdAndDelete(unauthorizedUser._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test

    test('should allow access to incident reports for report owner', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            ownerName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            ownerEmail: fc.emailAddress(),
            ownerPhone: fc.stringMatching(/^[0-9]{10}$/),
            ownerPassword: fc.string({ minLength: 8, maxLength: 50 }),
            qrCodeId: fc.string({ minLength: 5, maxLength: 50 }),
            latitude: fc.double({ min: -90, max: 90 }),
            longitude: fc.double({ min: -180, max: 180 }),
            accuracy: fc.double({ min: 1, max: 100 })
          }),
          async (testData) => {
            // Add unique timestamp to email to prevent duplicates
            const uniqueOwnerEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${testData.ownerEmail}`;
            
            // Create report owner user
            const reportOwner = await User.create({
              name: testData.ownerName,
              email: uniqueOwnerEmail,
              phone: testData.ownerPhone,
              password: testData.ownerPassword
            });

            // Create medical profile
            const medicalProfile = await MedicalProfile.create({
              userId: reportOwner._id,
              bloodType: 'A+',
              allergies: [],
              medications: [],
              emergencyContacts: [
                {
                  name: 'Default Contact',
                  phone: '9999999999',
                  relationship: 'Friend'
                }
              ]
            });

            // Create incident report
            const incidentReport = await IncidentReport.create({
              userId: reportOwner._id,
              qrCodeId: testData.qrCodeId,
              photo: {
                imageData: 'base64data',
                captureTimestamp: new Date(),
                format: 'image/jpeg',
                size: 1024,
                source: 'camera'
              },
              location: {
                type: 'Point',
                coordinates: [testData.longitude, testData.latitude],
                accuracy: testData.accuracy
              },
              vehicleProfile: medicalProfile._id,
              status: 'pending',
              notifications: {
                authorities: { sent: false },
                contacts: []
              }
            });

            // Generate auth token for report owner
            const ownerToken = generateAuthToken(
              reportOwner._id.toString(), 
              uniqueOwnerEmail
            );

            // Attempt to access report with owner token
            const response = await request(app)
              .get(`/api/emergency/report/${incidentReport._id}`)
              .set('Authorization', `Bearer ${ownerToken}`);

            // Assertions: Access should be allowed
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.report).toBeDefined();
            expect(response.body.report.reportId).toBe(incidentReport._id.toString());
            expect(response.body.report.userId).toBe(reportOwner._id.toString());

            // Clean up
            await IncidentReport.findByIdAndDelete(incidentReport._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(reportOwner._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test

    test('should allow access to incident reports for emergency authorities', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            ownerName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            ownerEmail: fc.emailAddress(),
            ownerPhone: fc.stringMatching(/^[0-9]{10}$/),
            ownerPassword: fc.string({ minLength: 8, maxLength: 50 }),
            
            authorityName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            authorityEmail: fc.emailAddress(),
            authorityPhone: fc.stringMatching(/^[0-9]{10}$/),
            authorityPassword: fc.string({ minLength: 8, maxLength: 50 }),
            
            qrCodeId: fc.string({ minLength: 5, maxLength: 50 }),
            latitude: fc.double({ min: -90, max: 90 }),
            longitude: fc.double({ min: -180, max: 180 }),
            accuracy: fc.double({ min: 1, max: 100 })
          }).filter(data => 
            data.ownerEmail !== data.authorityEmail && 
            data.ownerPhone !== data.authorityPhone
          ),
          async (testData) => {
            // Add unique timestamps to emails to prevent duplicates
            const uniqueOwnerEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${testData.ownerEmail}`;
            const uniqueAuthorityEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${testData.authorityEmail}`;
            
            // Create report owner user
            const reportOwner = await User.create({
              name: testData.ownerName,
              email: uniqueOwnerEmail,
              phone: testData.ownerPhone,
              password: testData.ownerPassword
            });

            // Create authority user
            const authorityUser = await User.create({
              name: testData.authorityName,
              email: uniqueAuthorityEmail,
              phone: testData.authorityPhone,
              password: testData.authorityPassword,
              role: 'authority'
            });

            // Create medical profile
            const medicalProfile = await MedicalProfile.create({
              userId: reportOwner._id,
              bloodType: 'B+',
              allergies: [],
              medications: [],
              emergencyContacts: [
                {
                  name: 'Default Contact',
                  phone: '9999999999',
                  relationship: 'Friend'
                }
              ]
            });

            // Create incident report
            const incidentReport = await IncidentReport.create({
              userId: reportOwner._id,
              qrCodeId: testData.qrCodeId,
              photo: {
                imageData: 'base64data',
                captureTimestamp: new Date(),
                format: 'image/jpeg',
                size: 1024,
                source: 'camera'
              },
              location: {
                type: 'Point',
                coordinates: [testData.longitude, testData.latitude],
                accuracy: testData.accuracy
              },
              vehicleProfile: medicalProfile._id,
              status: 'sent',
              notifications: {
                authorities: { sent: true, sentAt: new Date() },
                contacts: []
              }
            });

            // Generate auth token for authority user with role
            const authorityToken = generateAuthToken(
              authorityUser._id.toString(), 
              uniqueAuthorityEmail,
              'authority'
            );

            // Attempt to access report with authority token
            const response = await request(app)
              .get(`/api/emergency/report/${incidentReport._id}`)
              .set('Authorization', `Bearer ${authorityToken}`);

            // Assertions: Access should be allowed for authorities
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.report).toBeDefined();
            expect(response.body.report.reportId).toBe(incidentReport._id.toString());

            // Clean up
            await IncidentReport.findByIdAndDelete(incidentReport._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(reportOwner._id);
            await User.findByIdAndDelete(authorityUser._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test

    test('should allow access to incident reports for designated emergency contacts', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            ownerName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            ownerEmail: fc.emailAddress(),
            ownerPhone: fc.stringMatching(/^[0-9]{10}$/),
            ownerPassword: fc.string({ minLength: 8, maxLength: 50 }),
            
            contactName: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            contactEmail: fc.emailAddress(),
            contactPhone: fc.stringMatching(/^[0-9]{10}$/),
            contactPassword: fc.string({ minLength: 8, maxLength: 50 }),
            
            qrCodeId: fc.string({ minLength: 5, maxLength: 50 }),
            latitude: fc.double({ min: -90, max: 90 }),
            longitude: fc.double({ min: -180, max: 180 }),
            accuracy: fc.double({ min: 1, max: 100 })
          }).filter(data => 
            data.ownerEmail !== data.contactEmail && 
            data.ownerPhone !== data.contactPhone
          ),
          async (testData) => {
            // Add unique timestamps to emails to prevent duplicates
            const uniqueOwnerEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${testData.ownerEmail}`;
            const uniqueContactEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${testData.contactEmail}`;
            
            // Create report owner user
            const reportOwner = await User.create({
              name: testData.ownerName,
              email: uniqueOwnerEmail,
              phone: testData.ownerPhone,
              password: testData.ownerPassword
            });

            // Create emergency contact user with matching phone
            const emergencyContactUser = await User.create({
              name: testData.contactName,
              email: uniqueContactEmail,
              phone: testData.contactPhone,
              password: testData.contactPassword
            });

            // Create medical profile with emergency contact
            const medicalProfile = await MedicalProfile.create({
              userId: reportOwner._id,
              bloodType: 'AB+',
              allergies: [],
              medications: [],
              emergencyContacts: [
                {
                  name: testData.contactName,
                  phone: testData.contactPhone, // Matches emergency contact user's phone
                  relationship: 'Family'
                }
              ]
            });

            // Create incident report
            const incidentReport = await IncidentReport.create({
              userId: reportOwner._id,
              qrCodeId: testData.qrCodeId,
              photo: {
                imageData: 'base64data',
                captureTimestamp: new Date(),
                format: 'image/jpeg',
                size: 1024,
                source: 'camera'
              },
              location: {
                type: 'Point',
                coordinates: [testData.longitude, testData.latitude],
                accuracy: testData.accuracy
              },
              vehicleProfile: medicalProfile._id,
              status: 'sent',
              notifications: {
                authorities: { sent: true, sentAt: new Date() },
                contacts: [
                  {
                    contactId: medicalProfile.emergencyContacts[0]._id,
                    contactName: testData.contactName,
                    sent: true,
                    sentAt: new Date()
                  }
                ]
              }
            });

            // Generate auth token for emergency contact user
            const contactToken = generateAuthToken(
              emergencyContactUser._id.toString(), 
              uniqueContactEmail
            );

            // Attempt to access report with emergency contact token
            const response = await request(app)
              .get(`/api/emergency/report/${incidentReport._id}`)
              .set('Authorization', `Bearer ${contactToken}`);

            // Assertions: Access should be allowed for designated emergency contacts
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(response.body.report).toBeDefined();
            expect(response.body.report.reportId).toBe(incidentReport._id.toString());

            // Clean up
            await IncidentReport.findByIdAndDelete(incidentReport._id);
            await MedicalProfile.findByIdAndDelete(medicalProfile._id);
            await User.findByIdAndDelete(reportOwner._id);
            await User.findByIdAndDelete(emergencyContactUser._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test
  });
});

