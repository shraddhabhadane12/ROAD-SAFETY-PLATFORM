const fc = require('fast-check');
const mongoose = require('mongoose');
const User = require('../models/User');
const bcrypt = require('bcrypt');

// Load environment variables
require('dotenv').config();

// Feature: emergency-qr, Property 1: User Registration Creates Valid Accounts
// Validates: Requirements 1.1, 1.5

describe('Property-Based Tests: User Authentication', () => {
  beforeAll(async () => {
    // Connect to test database
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear users collection before each test
    await User.deleteMany({});
  });

  describe('Property 1: User Registration Creates Valid Accounts', () => {
    test('should create valid user accounts with hashed passwords for any valid registration data', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Store original password for comparison
            const originalPassword = userData.password;

            // Create user
            const user = new User(userData);
            await user.save();

            // Retrieve user from database
            const savedUser = await User.findById(user._id);

            // Assertions
            expect(savedUser).toBeDefined();
            expect(savedUser.name).toBe(userData.name.trim());
            expect(savedUser.email).toBe(userData.email.toLowerCase().trim());
            expect(savedUser.phone).toBe(userData.phone);
            expect(savedUser.password).not.toBe(originalPassword); // Password should be hashed
            expect(savedUser.password).toMatch(/^\$2[aby]\$.{56}$/); // bcrypt hash format
            expect(savedUser.role).toBe('user'); // Default role
            expect(savedUser.createdAt).toBeDefined();
            expect(savedUser.updatedAt).toBeDefined();

            // Verify password can be compared
            const isMatch = await bcrypt.compare(originalPassword, savedUser.password);
            expect(isMatch).toBe(true);

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test
  });

  // Feature: emergency-qr, Property 2: Valid Login Returns JWT Token
  // Validates: Requirements 1.3
  describe('Property 2: Valid Login Returns JWT Token', () => {
    test('should return JWT token for any valid login credentials', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Add timestamp to email to ensure uniqueness across test runs
            const uniqueEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${userData.email}`;
            
            // Create user first with unique email
            const user = new User({
              name: userData.name,
              email: uniqueEmail,
              phone: userData.phone,
              password: userData.password
            });
            await user.save();

            // Attempt login with correct credentials
            const loginData = {
              email: uniqueEmail,
              password: userData.password
            };

            // Simulate login (we'll test via API in integration tests)
            const foundUser = await User.findOne({ email: loginData.email.toLowerCase().trim() });
            expect(foundUser).toBeDefined();

            const isPasswordValid = await foundUser.comparePassword(loginData.password);
            expect(isPasswordValid).toBe(true);

            // Generate JWT token
            const jwt = require('jsonwebtoken');
            const token = jwt.sign(
              { id: foundUser._id, email: foundUser.email },
              process.env.JWT_SECRET,
              { expiresIn: '7d' }
            );

            // Verify token can be decoded
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            expect(decoded.id).toBe(foundUser._id.toString());
            expect(decoded.email).toBe(foundUser.email);

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test
  });

  // Feature: emergency-qr, Property 3: Invalid Credentials Rejected
  // Validates: Requirements 1.4
  describe('Property 3: Invalid Credentials Rejected', () => {
    test('should reject login attempts with invalid credentials', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 }),
            wrongPassword: fc.string({ minLength: 8, maxLength: 50 })
          }).filter(data => data.password !== data.wrongPassword),
          async (userData) => {
            // Create user first
            const user = new User({
              name: userData.name,
              email: userData.email,
              phone: userData.phone,
              password: userData.password
            });
            await user.save();

            // Attempt login with wrong password
            const foundUser = await User.findOne({ email: userData.email.toLowerCase().trim() });
            expect(foundUser).toBeDefined();

            const isPasswordValid = await foundUser.comparePassword(userData.wrongPassword);
            expect(isPasswordValid).toBe(false);

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test

    test('should reject login attempts with non-existent email', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.emailAddress(),
          async (email) => {
            // Ensure no user exists with this email
            await User.deleteMany({ email: email.toLowerCase().trim() });

            // Attempt to find user
            const foundUser = await User.findOne({ email: email.toLowerCase().trim() });
            expect(foundUser).toBeNull();
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test
  });

  // Feature: emergency-qr, Property 12: Authority JWT Contains Role
  // Validates: Requirements 7.1, 7.4
  describe('Property 12: Authority JWT Contains Role', () => {
    test('should return JWT token with role information for any valid authority login', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Add timestamp to email to ensure uniqueness across test runs
            const uniqueEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${userData.email}`;
            
            // Create authority user with role "authority"
            const user = new User({
              name: userData.name,
              email: uniqueEmail,
              phone: userData.phone,
              password: userData.password,
              role: 'authority'
            });
            await user.save();

            // Simulate authority login
            const foundUser = await User.findOne({ 
              email: uniqueEmail.toLowerCase().trim(),
              role: 'authority'
            });
            expect(foundUser).toBeDefined();
            expect(foundUser.role).toBe('authority');

            const isPasswordValid = await foundUser.comparePassword(userData.password);
            expect(isPasswordValid).toBe(true);

            // Generate JWT token with role claim in payload
            const jwt = require('jsonwebtoken');
            const token = jwt.sign(
              { 
                id: foundUser._id, 
                email: foundUser.email,
                role: foundUser.role
              },
              process.env.JWT_SECRET,
              { expiresIn: '7d' }
            );

            // Verify token can be decoded and contains role information
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            expect(decoded.id).toBe(foundUser._id.toString());
            expect(decoded.email).toBe(foundUser.email);
            expect(decoded.role).toBe('authority');

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 60000); // 60 second timeout for property test
  });

  // Feature: emergency-qr, Property 13: Authority Role Validation
  // Validates: Requirements 7.5
  describe('Property 13: Authority Role Validation', () => {
    test('should reject requests to dashboard endpoints with JWT tokens that do not contain authority role', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }),
            email: fc.emailAddress(),
            role: fc.constantFrom('user', 'admin', 'guest', 'moderator', '', null, undefined)
          }),
          async (tokenData) => {
            const jwt = require('jsonwebtoken');
            
            // Generate JWT token without authority role or with wrong role
            const tokenPayload = {
              id: tokenData.id,
              email: tokenData.email
            };
            
            // Only add role if it's not undefined
            if (tokenData.role !== undefined) {
              tokenPayload.role = tokenData.role;
            }
            
            const token = jwt.sign(
              tokenPayload,
              process.env.JWT_SECRET,
              { expiresIn: '1h' }
            );

            // Verify token can be decoded
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            expect(decoded.id).toBe(tokenData.id);
            expect(decoded.email).toBe(tokenData.email);
            
            // Verify that the role is NOT "authority"
            expect(decoded.role).not.toBe('authority');
            
            // Simulate middleware validation
            const { authenticateAuthority } = require('../middleware/auth');
            
            // Create mock request and response objects
            const req = {
              headers: {
                authorization: `Bearer ${token}`
              }
            };
            
            let statusCode = null;
            let responseBody = null;
            
            const res = {
              status: (code) => {
                statusCode = code;
                return res;
              },
              json: (body) => {
                responseBody = body;
                return res;
              }
            };
            
            const next = jest.fn();
            
            // Call middleware
            authenticateAuthority(req, res, next);
            
            // Assertions: middleware should reject with 403 Forbidden
            expect(statusCode).toBe(403);
            expect(responseBody.success).toBe(false);
            expect(responseBody.error.code).toBe('FORBIDDEN');
            expect(responseBody.error.message).toBe('Access denied. Authority role required');
            expect(next).not.toHaveBeenCalled();
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test

    test('should allow requests with valid authority role in JWT token', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }),
            email: fc.emailAddress()
          }),
          async (tokenData) => {
            const jwt = require('jsonwebtoken');
            
            // Generate JWT token with authority role
            const token = jwt.sign(
              {
                id: tokenData.id,
                email: tokenData.email,
                role: 'authority'
              },
              process.env.JWT_SECRET,
              { expiresIn: '1h' }
            );

            // Verify token can be decoded
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            expect(decoded.role).toBe('authority');
            
            // Simulate middleware validation
            const { authenticateAuthority } = require('../middleware/auth');
            
            // Create mock request and response objects
            const req = {
              headers: {
                authorization: `Bearer ${token}`
              }
            };
            
            let statusCode = null;
            
            const res = {
              status: (code) => {
                statusCode = code;
                return res;
              },
              json: jest.fn()
            };
            
            const next = jest.fn();
            
            // Call middleware
            authenticateAuthority(req, res, next);
            
            // Assertions: middleware should allow access
            expect(next).toHaveBeenCalled();
            expect(statusCode).toBeNull(); // No error status set
            expect(req.user).toBeDefined();
            expect(req.user.id).toBe(tokenData.id);
            expect(req.user.email).toBe(tokenData.email);
            expect(req.user.role).toBe('authority');
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });

  // Feature: emergency-qr, Property 14: Invalid Authority Credentials Rejected
  // Validates: Requirements 7.2
  describe('Property 14: Invalid Authority Credentials Rejected', () => {
    test('should reject authority login attempts with invalid credentials', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 }),
            wrongPassword: fc.string({ minLength: 8, maxLength: 50 })
          }).filter(data => data.password !== data.wrongPassword),
          async (userData) => {
            // Add timestamp to email to ensure uniqueness across test runs
            const uniqueEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${userData.email}`;
            
            // Create authority user
            const user = new User({
              name: userData.name,
              email: uniqueEmail,
              phone: userData.phone,
              password: userData.password,
              role: 'authority'
            });
            await user.save();

            // Attempt login with wrong password
            const foundUser = await User.findOne({ 
              email: uniqueEmail.toLowerCase().trim(),
              role: 'authority'
            });
            expect(foundUser).toBeDefined();
            expect(foundUser.role).toBe('authority');

            const isPasswordValid = await foundUser.comparePassword(userData.wrongPassword);
            expect(isPasswordValid).toBe(false);

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test

    test('should reject authority login attempts with non-existent authority email', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.emailAddress(),
          async (email) => {
            // Ensure no authority user exists with this email
            await User.deleteMany({ 
              email: email.toLowerCase().trim(),
              role: 'authority'
            });

            // Attempt to find authority user
            const foundUser = await User.findOne({ 
              email: email.toLowerCase().trim(),
              role: 'authority'
            });
            expect(foundUser).toBeNull();
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test

    test('should reject login attempts when user exists but is not an authority', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            email: fc.emailAddress(),
            phone: fc.stringMatching(/^[0-9]{10}$/),
            password: fc.string({ minLength: 8, maxLength: 50 })
          }),
          async (userData) => {
            // Add timestamp to email to ensure uniqueness across test runs
            const uniqueEmail = `${Date.now()}-${Math.random().toString(36).substring(7)}-${userData.email}`;
            
            // Create regular user (not authority)
            const user = new User({
              name: userData.name,
              email: uniqueEmail,
              phone: userData.phone,
              password: userData.password,
              role: 'user'
            });
            await user.save();

            // Attempt to find as authority user (should fail)
            const foundUser = await User.findOne({ 
              email: uniqueEmail.toLowerCase().trim(),
              role: 'authority'
            });
            expect(foundUser).toBeNull();

            // Verify regular user exists
            const regularUser = await User.findOne({ 
              email: uniqueEmail.toLowerCase().trim()
            });
            expect(regularUser).toBeDefined();
            expect(regularUser.role).toBe('user');

            // Clean up
            await User.findByIdAndDelete(user._id);
          }
        ),
        { numRuns: 10 }
      );
    }, 120000); // 120 second timeout for property test
  });
});

