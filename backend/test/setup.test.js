const request = require('supertest');

describe('Project Setup Verification', () => {
  test('should verify required dependencies are installed', () => {
    // Verify core dependencies can be imported
    expect(() => require('express')).not.toThrow();
    expect(() => require('mongoose')).not.toThrow();
    expect(() => require('jsonwebtoken')).not.toThrow();
    expect(() => require('bcrypt')).not.toThrow();
    expect(() => require('twilio')).not.toThrow();
    expect(() => require('qrcode')).not.toThrow();
    expect(() => require('cors')).not.toThrow();
    expect(() => require('dotenv')).not.toThrow();
  });

  test('should verify environment variables are loaded', () => {
    require('dotenv').config();
    
    // Check that environment variables are accessible
    expect(process.env.JWT_SECRET).toBeDefined();
    expect(process.env.TWILIO_ACCOUNT_SID).toBeDefined();
    expect(process.env.TWILIO_AUTH_TOKEN).toBeDefined();
    expect(process.env.TWILIO_PHONE_NUMBER).toBeDefined();
  });

  test('should verify database config module exists', () => {
    expect(() => require('../config/db')).not.toThrow();
  });
});

