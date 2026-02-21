const mongoose = require('mongoose');

// Configuration constants
const DB_CONFIG = {
  serverSelectionTimeoutMS: 5000,
  maxPoolSize: 10,
  minPoolSize: 2,
  socketTimeoutMS: 45000,
  family: 4 // Use IPv4, skip trying IPv6
};

// Error message helper
const logError = (message, details = '') => {
  console.error(`\n❌ ${message}`);
  if (details) console.error(details);
  console.error('');
};

// Get helpful error message based on error type
const getErrorHelp = (error) => {
  const errorMsg = error.message.toLowerCase();
  
  if (errorMsg.includes('econnrefused')) {
    return [
      '💡 MongoDB is not running. Please:',
      '   1. Install MongoDB from: https://www.mongodb.com/try/download/community',
      '   2. Start MongoDB service',
      '   OR use MongoDB Atlas (cloud): https://www.mongodb.com/cloud/atlas'
    ].join('\n');
  }
  
  if (errorMsg.includes('authentication failed')) {
    return '💡 MongoDB authentication failed. Check your credentials in .env';
  }
  
  if (errorMsg.includes('enotfound')) {
    return '💡 MongoDB host not found. Check MONGODB_URI in .env';
  }
  
  return '💡 Check your MongoDB connection string and network settings';
};

// Setup connection event handlers
const setupConnectionHandlers = () => {
  mongoose.connection.on('connected', () => {
    console.log('📡 MongoDB connection established');
  });

  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected');
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    try {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    } catch (err) {
      console.error('Error closing MongoDB connection:', err);
      process.exit(1);
    }
  });
};

const connectDB = async () => {
  try {
    // Validate environment variable
    if (!process.env.MONGODB_URI) {
      logError(
        'ERROR: MONGODB_URI environment variable is not defined',
        'Please set MONGODB_URI in your .env file'
      );
      process.exit(1);
    }

    // Set mongoose options
    mongoose.set('strictQuery', false);

    // Setup event handlers
    setupConnectionHandlers();

    // Connect to MongoDB
    const conn = await mongoose.connect(process.env.MONGODB_URI, DB_CONFIG);

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    console.log(`📊 Database: ${conn.connection.name}`);
    
    return conn;
  } catch (error) {
    logError('MongoDB Connection Failed!', `Error: ${error.message}`);
    console.error(getErrorHelp(error));
    
    process.exit(1);
  }
};

module.exports = connectDB;
