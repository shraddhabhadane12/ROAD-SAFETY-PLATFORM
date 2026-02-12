require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');

async function resetUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected\n');

    // Delete existing test users
    await User.deleteMany({ email: { $in: ['test@example.com', 'authority@emergencyqr.com'] } });
    console.log('🗑️  Deleted existing test users\n');

    // Create regular user
    const regularUser = new User({
      name: 'Test User',
      email: 'test@example.com',
      phone: '9876543210',
      password: 'password123',
      role: 'user'
    });
    await regularUser.save();
    console.log('✅ Created regular user');
    console.log('   Email: test@example.com');
    console.log('   Password: password123\n');

    // Create authority user
    const authorityUser = new User({
      name: 'Emergency Authority',
      email: 'authority@emergencyqr.com',
      phone: '1234567890',
      password: 'Authority@123',
      role: 'authority'
    });
    await authorityUser.save();
    console.log('✅ Created authority user');
    console.log('   Email: authority@emergencyqr.com');
    console.log('   Password: Authority@123\n');

    // Verify passwords work
    console.log('🔍 Verifying passwords...\n');
    
    const testUser = await User.findOne({ email: 'test@example.com' });
    const testUserValid = await testUser.comparePassword('password123');
    console.log(`Regular user password: ${testUserValid ? '✅ VALID' : '❌ INVALID'}`);

    const authUser = await User.findOne({ email: 'authority@emergencyqr.com' });
    const authUserValid = await authUser.comparePassword('Authority@123');
    console.log(`Authority user password: ${authUserValid ? '✅ VALID' : '❌ INVALID'}`);

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✅ All users created successfully!');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

resetUsers();
