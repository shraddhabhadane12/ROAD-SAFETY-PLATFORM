require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Validate required environment variables
const requiredEnvVars = [
  { name: 'MONGODB_URI', description: 'MongoDB connection string' },
  { name: 'JWT_SECRET', description: 'JWT secret key for token signing' },
  { name: 'ENCRYPTION_KEY', description: 'Encryption key for sensitive data' }
];

// Optional environment variables (will show warnings if missing)
const optionalEnvVars = [
  { name: 'TWILIO_ACCOUNT_SID', description: 'Twilio Account SID (for SMS notifications)' },
  { name: 'TWILIO_AUTH_TOKEN', description: 'Twilio Auth Token (for SMS notifications)' },
  { name: 'TWILIO_PHONE_NUMBER', description: 'Twilio phone number (for SMS notifications)' },
  { name: 'EMERGENCY_AUTHORITY_PHONE', description: 'Emergency authority phone number' }
];

const missingEnvVars = requiredEnvVars.filter(({ name }) => !process.env[name]);

if (missingEnvVars.length > 0) {
  console.error('❌ ERROR: Missing required environment variables:');
  missingEnvVars.forEach(({ name, description }) => {
    console.error(`  - ${name}: ${description}`);
  });
  console.error('\nPlease create a .env file based on .env.example and provide all required values.');
  console.error('See .env.example for detailed instructions.');
  process.exit(1);
}

// Check optional variables and show warnings
const missingOptionalVars = optionalEnvVars.filter(({ name }) => !process.env[name]);
if (missingOptionalVars.length > 0) {
  console.warn('⚠️  WARNING: Optional environment variables not configured:');
  missingOptionalVars.forEach(({ name, description }) => {
    console.warn(`  - ${name}: ${description}`);
  });
  console.warn('SMS notifications will be disabled. Configure these variables to enable SMS functionality.\n');
}

// Log successful validation
console.log('✅ Environment variables validated successfully');


// Connect to MongoDB
connectDB();

const app = express();

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Body parser middleware - increase limit for photo uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check route
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'EmergencyQR API is running' });
});

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/qr', require('./routes/qr'));
app.use('/api/alert', require('./routes/alert'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/emergency', require('./routes/photoReport'));

// Error handling middleware
app.use((err, req, res, next) => {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] Unhandled error:`, {
    error: err.message,
    stack: err.stack,
    method: req.method,
    path: req.path,
    context: 'Global error handler'
  });
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred'
    }
  });
});

const PORT = process.env.PORT || 5000;

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
