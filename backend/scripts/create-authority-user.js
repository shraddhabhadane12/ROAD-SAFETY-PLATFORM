const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

const createAuthorityUser = async () => {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr';
    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB Connected');

    // Check if authority user already exists
    const existingAuthority = await User.findOne({ email: 'authority@emergencyqr.com' });
    
    if (existingAuthority) {
      console.log('ℹ️  Authority user already exists!');
      console.log('\n📋 Authority Login Credentials:');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('Email:    authority@emergencyqr.com');
      console.log('Password: Authority@123');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('\n🌐 Login URL: http://localhost:5173/authority/login');
      await mongoose.connection.close();
      return;
    }

    // Create authority user
    const authorityUser = await User.create({
      name: 'Emergency Authority',
      email: 'authority@emergencyqr.com',
      phone: '9999999999',
      password: 'Authority@123',
      role: 'authority'
    });

    console.log('✅ Authority user created successfully!');
    console.log('\n📋 Authority Login Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('Email:    authority@emergencyqr.com');
    console.log('Password: Authority@123');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🌐 Login URL: http://localhost:5173/authority/login');
    console.log('\n⚠️  IMPORTANT: Change this password in production!');

    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  } catch (error) {
    console.error('❌ Error creating authority user:', error.message);
    process.exit(1);
  }
};

createAuthorityUser();
