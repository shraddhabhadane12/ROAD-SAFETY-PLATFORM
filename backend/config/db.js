const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Check if MONGODB_URI is provided
    if (!process.env.MONGODB_URI) {
      const timestamp = new Date().toISOString();
      console.error(`[${timestamp}] ERROR: MONGODB_URI environment variable is not defined`, {
        context: 'Database connection initialization'
      });
      process.exit(1);
    }

    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Database connection error:`, {
      error: error.message,
      stack: error.stack,
      context: 'MongoDB connection attempt'
    });
    process.exit(1);
  }
};

module.exports = connectDB;
