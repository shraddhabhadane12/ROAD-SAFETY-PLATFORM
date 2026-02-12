const request = require('supertest');
const express = require('express');
const jwt = require('jsonwebtoken');
const { authenticateAuthority } = require('../middleware/auth');

// Create a test app
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // Test route protected by authority middleware
  app.get('/test/authority', authenticateAuthority, (req, res) => {
    res.json({
      success: true,
      user: req.user
    });
  });
  
  return app;
};

describe('Authority Middleware Tests', () => {
  let app;
  const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-development';

  beforeAll(() => {
    // Ensure JWT_SECRET is set
    if (!process.env.JWT_SECRET) {
      process.env.JWT_SECRET = 'test-secret-key-for-development';
    }
    app = createTestApp();
  });

  describe('authenticateAuthority middleware', () => {
    test('should allow access with valid authority token', async () => {
      // Create a valid authority token
      const token = jwt.sign(
        { 
          id: 'user123', 
          email: 'authority@example.com',
          role: 'authority'
        },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/test/authority')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.user.id).toBe('user123');
      expect(response.body.user.email).toBe('authority@example.com');
      expect(response.body.user.role).toBe('authority');
    });

    test('should return 403 when token does not have authority role', async () => {
      // Create a token without authority role
      const token = jwt.sign(
        { 
          id: 'user123', 
          email: 'user@example.com'
        },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/test/authority')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
      expect(response.body.error.message).toBe('Access denied. Authority role required');
    });

    test('should return 403 when token has user role instead of authority', async () => {
      // Create a token with user role
      const token = jwt.sign(
        { 
          id: 'user123', 
          email: 'user@example.com',
          role: 'user'
        },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/test/authority')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    test('should return 401 when no token is provided', async () => {
      const response = await request(app)
        .get('/test/authority');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });

    test('should return 401 when token is invalid', async () => {
      const response = await request(app)
        .get('/test/authority')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('INVALID_TOKEN');
    });

    test('should return 401 when Authorization header does not start with Bearer', async () => {
      const token = jwt.sign(
        { 
          id: 'user123', 
          email: 'authority@example.com',
          role: 'authority'
        },
        JWT_SECRET,
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/test/authority')
        .set('Authorization', token); // Missing 'Bearer ' prefix

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('MISSING_TOKEN');
    });
  });
});

