const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const User = require('../models/User');
const MedicalProfile = require('../models/MedicalProfile');
const QRCode = require('../models/QRCode');
require('dotenv').config();

const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/emergencyqr-test';

mongoose.connect(mongoUri);

async function setupCompleteTestUser() {
  try {
    console.log(`✅ MongoDB Connected to: ${mongoUri}`);
    
    // Check if user already exists
    let user = await User.findOne({ email: 'test@example.com' });
    
    if (!user) {
      // Create test user
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('password123', salt);

      user = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: hashedPassword,
        phone: '9876543210',
      });

      await user.save();
      console.log('✅ Test user created');
    } else {
      console.log('✅ Test user already exists');
    }

    // Check if medical profile exists
    let profile = await MedicalProfile.findOne({ userId: user._id });
    
    if (!profile) {
      // Create medical profile with emergency contacts
      profile = new MedicalProfile({
        userId: user._id,
        bloodType: 'O+',
        allergies: ['None'],
        medications: ['None'],
        medicalConditions: ['None'],
        emergencyContacts: [
          {
            name: 'Emergency Contact 1',
            phone: '9999999991',
            relationship: 'Family'
          },
          {
            name: 'Emergency Contact 2',
            phone: '9999999992',
            relationship: 'Friend'
          }
        ],
        vehicleInfo: {
          make: 'Toyota',
          model: 'Camry',
          year: 2020,
          licensePlate: 'MH01AB1234',
          color: 'Silver'
        }
      });

      await profile.save();
      console.log('✅ Medical profile created with emergency contacts');
    } else {
      console.log('✅ Medical profile already exists');
    }

    // Check if QR code exists
    let qrCode = await QRCode.findOne({ userId: user._id });
    
    if (!qrCode) {
      // Generate unique QR token
      const token = crypto.randomBytes(16).toString('hex');
      
      // Generate QR code image URL (using a QR code API)
      const emergencyUrl = `http://localhost:5174/emergency/${token}`;
      const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(emergencyUrl)}`;
      
      qrCode = new QRCode({
        userId: user._id,
        token: token,
        qrImageUrl: qrImageUrl,
        isActive: true
      });

      await qrCode.save();
      console.log('✅ QR code generated');
    } else {
      console.log('✅ QR code already exists');
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📋 COMPLETE TEST USER SETUP');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n🔐 Login Credentials:');
    console.log('   Email:    test@example.com');
    console.log('   Password: password123');
    console.log('\n🏥 Medical Profile:');
    console.log('   Blood Type: O+');
    console.log('   Emergency Contacts: 2 contacts added');
    console.log('\n📱 QR Code:');
    console.log(`   Token: ${qrCode.token}`);
    console.log(`   QR URL: http://localhost:5174/emergency/${qrCode.token}`);
    console.log('\n🌐 Quick Links:');
    console.log('   Login:      http://localhost:5174/login');
    console.log('   Dashboard:  http://localhost:5174/dashboard');
    console.log('   Emergency:  http://localhost:5174/emergency/' + qrCode.token);
    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('\n✅ Setup complete! You can now:');
    console.log('   1. Login with the credentials above');
    console.log('   2. View your QR code in the dashboard');
    console.log('   3. Test emergency alert by visiting the Emergency URL');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error setting up test user:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

setupCompleteTestUser();
