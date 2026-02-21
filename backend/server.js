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

// CORS configuration - allow both localhost and network IP
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      'http://localhost:5173',
      'http://192.168.1.36:5173',
      process.env.FRONTEND_URL
    ].filter(Boolean);

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all origins in development
    }
  },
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

// ─── Socket.io real-time server ───
const http = require('http');
const { Server } = require('socket.io');
const { setIO } = require('./utils/socket');

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://192.168.1.36:5173', process.env.FRONTEND_URL].filter(Boolean),
    methods: ['GET', 'POST', 'PATCH'],
    credentials: true
  }
});

// Store io instance so routes can emit events
setIO(io);

io.on('connection', (socket) => {
  console.log(`⚡ Socket connected: ${socket.id}`);

  socket.on('join-authority', () => {
    socket.join('authority-room');
    console.log(`🔒 Authority joined room: ${socket.id}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Socket disconnected: ${socket.id}`);
  });
});

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`⚡ Socket.io ready for real-time connections`);
  });
}

module.exports = app;
