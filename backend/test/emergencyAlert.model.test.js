const mongoose = require('mongoose');
const EmergencyAlert = require('../models/EmergencyAlert');

describe('EmergencyAlert Model', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr_test';
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    // Clean up and close connection
    await EmergencyAlert.deleteMany({});
    await mongoose.connection.close();
  });

  afterEach(async () => {
    // Clean up after each test
    await EmergencyAlert.deleteMany({});
  });

  describe('Schema Validation', () => {
    it('should create an alert with valid data', async () => {
      const alertData = {
        alertNumber: 'A001',
        qrToken: 'test-token-12345678901234567890',
        location: {
          lat: 28.6139,
          lng: 77.2090
        },
        status: 'active'
      };

      const alert = new EmergencyAlert(alertData);
      const savedAlert = await alert.save();

      expect(savedAlert.alertNumber).toBe('A001');
      expect(savedAlert.qrToken).toBe('test-token-12345678901234567890');
      expect(savedAlert.location.lat).toBe(28.6139);
      expect(savedAlert.location.lng).toBe(77.2090);
      expect(savedAlert.status).toBe('active');
      expect(savedAlert.timestamp).toBeDefined();
    });

    it('should reject latitude outside valid range', async () => {
      const alertData = {
        alertNumber: 'A002',
        qrToken: 'test-token-12345678901234567890',
        location: {
          lat: 91, // Invalid: > 90
          lng: 77.2090
        }
      };

      const alert = new EmergencyAlert(alertData);
      await expect(alert.save()).rejects.toThrow();
    });

    it('should reject longitude outside valid range', async () => {
      const alertData = {
        alertNumber: 'A003',
        qrToken: 'test-token-12345678901234567890',
        location: {
          lat: 28.6139,
          lng: 181 // Invalid: > 180
        }
      };

      const alert = new EmergencyAlert(alertData);
      await expect(alert.save()).rejects.toThrow();
    });

    it('should reject invalid status', async () => {
      const alertData = {
        alertNumber: 'A004',
        qrToken: 'test-token-12345678901234567890',
        location: {
          lat: 28.6139,
          lng: 77.2090
        },
        status: 'invalid-status'
      };

      const alert = new EmergencyAlert(alertData);
      await expect(alert.save()).rejects.toThrow();
    });

    it('should enforce unique alertNumber', async () => {
      const alertData = {
        alertNumber: 'A005',
        qrToken: 'test-token-12345678901234567890',
        location: {
          lat: 28.6139,
          lng: 77.2090
        }
      };

      const alert1 = new EmergencyAlert(alertData);
      await alert1.save();

      const alert2 = new EmergencyAlert(alertData);
      await expect(alert2.save()).rejects.toThrow();
    });
  });

  describe('Auto-increment Alert Number', () => {
    it('should generate A001 for first alert', async () => {
      const alertNumber = await EmergencyAlert.generateAlertNumber();
      expect(alertNumber).toBe('A001');
    });

    it('should generate A002 after A001', async () => {
      await EmergencyAlert.create({
        alertNumber: 'A001',
        qrToken: 'test-token-12345678901234567890',
        location: { lat: 28.6139, lng: 77.2090 }
      });

      const alertNumber = await EmergencyAlert.generateAlertNumber();
      expect(alertNumber).toBe('A002');
    });

    it('should generate A010 after A009', async () => {
      await EmergencyAlert.create({
        alertNumber: 'A009',
        qrToken: 'test-token-12345678901234567890',
        location: { lat: 28.6139, lng: 77.2090 }
      });

      const alertNumber = await EmergencyAlert.generateAlertNumber();
      expect(alertNumber).toBe('A010');
    });

    it('should generate A100 after A099', async () => {
      await EmergencyAlert.create({
        alertNumber: 'A099',
        qrToken: 'test-token-12345678901234567890',
        location: { lat: 28.6139, lng: 77.2090 }
      });

      const alertNumber = await EmergencyAlert.generateAlertNumber();
      expect(alertNumber).toBe('A100');
    });
  });

  describe('Default Values', () => {
    it('should set default status to active', async () => {
      const alert = new EmergencyAlert({
        alertNumber: 'A006',
        qrToken: 'test-token-12345678901234567890',
        location: { lat: 28.6139, lng: 77.2090 }
      });

      const savedAlert = await alert.save();
      expect(savedAlert.status).toBe('active');
    });

    it('should set default smsDeliveryStatus', async () => {
      const alert = new EmergencyAlert({
        alertNumber: 'A007',
        qrToken: 'test-token-12345678901234567890',
        location: { lat: 28.6139, lng: 77.2090 }
      });

      const savedAlert = await alert.save();
      expect(savedAlert.smsDeliveryStatus.sent).toBe(0);
      expect(savedAlert.smsDeliveryStatus.failed).toBe(0);
    });

    it('should set timestamp automatically', async () => {
      const beforeTime = new Date();
      
      const alert = new EmergencyAlert({
        alertNumber: 'A008',
        qrToken: 'test-token-12345678901234567890',
        location: { lat: 28.6139, lng: 77.2090 }
      });

      const savedAlert = await alert.save();
      const afterTime = new Date();

      expect(savedAlert.timestamp).toBeDefined();
      expect(savedAlert.timestamp.getTime()).toBeGreaterThanOrEqual(beforeTime.getTime());
      expect(savedAlert.timestamp.getTime()).toBeLessThanOrEqual(afterTime.getTime());
    });
  });
});

