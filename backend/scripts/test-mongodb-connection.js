/**
 * MongoDB Connection Test Script
 * 
 * This script tests the MongoDB connection using the MONGODB_URI from .env
 * Run with: node scripts/test-mongodb-connection.js
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI;

console.log('🔍 Testing MongoDB Connection...\n');

if (!MONGODB_URI) {
  console.error('❌ Error: MONGODB_URI is not set in .env file');
  console.log('\nPlease add your MongoDB connection string to backend/.env:');
  console.log('MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/emergencyqr?retryWrites=true&w=majority\n');
  process.exit(1);
}

// Hide password in logs
const sanitizedUri = MONGODB_URI.replace(/\/\/([^:]+):([^@]+)@/, '//$1:****@');
console.log(`📡 Connecting to: ${sanitizedUri}\n`);

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB Connection Successful!\n');
    console.log('Connection Details:');
    console.log(`   Host: ${mongoose.connection.host}`);
    console.log(`   Database: ${mongoose.connection.name}`);
    console.log(`   Port: ${mongoose.connection.port || 'N/A (using SRV)'}`);
    console.log(`   Ready State: ${mongoose.connection.readyState} (1 = connected)\n`);
    
    console.log('🎉 Your MongoDB Atlas setup is working correctly!');
    console.log('You can now start the backend server with: npm start\n');
    
    mongoose.connection.close();
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ MongoDB Connection Failed!\n');
    console.error('Error Details:');
    console.error(`   Message: ${error.message}\n`);
    
    console.log('Troubleshooting Tips:');
    console.log('1. Check that your username and password are correct');
    console.log('2. Ensure network access is configured in MongoDB Atlas (allow 0.0.0.0/0)');
    console.log('3. Verify the database user has read/write permissions');
    console.log('4. Check for typos in the connection string');
    console.log('5. If password has special characters, make sure they are URL-encoded');
    console.log('\nFor detailed setup instructions, see: MONGODB_ATLAS_SETUP.md\n');
    
    process.exit(1);
  });

// Set a timeout in case connection hangs
setTimeout(() => {
  console.error('❌ Connection timeout after 30 seconds');
  console.log('\nThis might indicate:');
  console.log('- Network access not configured in MongoDB Atlas');
  console.log('- Firewall blocking MongoDB ports');
  console.log('- Incorrect cluster URL\n');
  process.exit(1);
}, 30000);
