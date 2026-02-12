require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const EmergencyAlert = require('../models/EmergencyAlert');
const { encryptData } = require('../services/incidentReport');

// Sample 1x1 red pixel PNG in base64
const testPhotoBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

async function addTestPhoto() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected\n');

    // Find the most recent incident report
    const report = await IncidentReport.findOne({}).sort({ createdAt: -1 });
    
    if (!report) {
      console.log('❌ No reports found');
      await mongoose.connection.close();
      return;
    }

    console.log(`📝 Found report: ${report._id}`);
    console.log(`   Alert Number: ${report.alertNumber}`);
    console.log(`   Current photo size: ${report.photo.size} bytes\n`);

    // Encrypt the test photo
    const encryptedPhoto = encryptData(testPhotoBase64);
    
    // Update the report with test photo
    report.photo.imageData = encryptedPhoto;
    report.photo.size = testPhotoBase64.length;
    report.photo.format = 'image/png';
    
    await report.save();

    console.log('✅ Test photo added successfully!\n');
    console.log('📊 Updated Report:');
    console.log(`   Report ID: ${report._id}`);
    console.log(`   Alert Number: ${report.alertNumber}`);
    console.log(`   Photo size: ${report.photo.size} bytes`);
    console.log(`   Photo format: ${report.photo.format}`);
    console.log(`   Encrypted length: ${encryptedPhoto.length} chars\n`);

    console.log('🎯 To view the photo:');
    console.log('   1. Login as authority: authority@emergencyqr.com / Authority@123');
    console.log(`   2. Click on Alert ${report.alertNumber} on the map`);
    console.log('   3. Photo should display in the popup!\n');

    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

addTestPhoto();
