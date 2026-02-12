const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');
require('dotenv').config();

// Connect to MongoDB using the same connection as the server
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';

mongoose.connect(mongoUri);

async function createDevUser() {
  try {
    console.log(`✅ MongoDB Connected to: ${mongoUri}`);
    
    // Check if user already exists
    const existingUser = await User.findOne({ email: 'test@example.com' });
    
    if (existingUser) {
      console.log('✅ Test user already exists!');
      console.log('\n📋 User Login Credentials:');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('Email:    test@example.com');
      console.log('Password: password123');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('\n🌐 Login URL: http://localhost:5174/login');
      process.exit(0);
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    // Create test user
    const user = new User({
      name: 'Test User',
      email: 'test@example.com',
      password: hashedPassword,
      phone: '9876543210',
    });

    await user.save();

    console.log('✅ Test user created successfully!');
    console.log('\n📋 User Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Email:    test@example.com');
    console.log('Password: password123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🌐 Login URL: http://localhost:5174/login');
    console.log('\n✅ You can now login with these credentials.');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
    process.exit(1);
  }
}

createDevUser();
