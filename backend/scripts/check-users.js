require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

async function checkUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected');

    // Find all users
    const users = await User.find({});
    console.log(`\n📊 Found ${users.length} users in database:\n`);

    for (const user of users) {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log(`Name:     ${user.name}`);
      console.log(`Email:    ${user.email}`);
      console.log(`Phone:    ${user.phone}`);
      console.log(`Role:     ${user.role}`);
      console.log(`Password Hash: ${user.password.substring(0, 20)}...`);
      
      // Test password comparison
      const testPasswords = user.role === 'authority' 
        ? ['Authority@123', 'authority123', 'password123']
        : ['password123', 'test123', 'Password123'];
      
      for (const testPassword of testPasswords) {
        const isValid = await user.comparePassword(testPassword);
        if (isValid) {
          console.log(`Password Test (${testPassword}): ✅ VALID`);
          break;
        }
      }
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkUsers();
