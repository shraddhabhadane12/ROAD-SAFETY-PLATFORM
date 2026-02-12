require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const IncidentReport = require('../models/IncidentReport');
const { decryptData } = require('../services/incidentReport');

async function checkReports() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ MongoDB Connected\n');

    const reports = await IncidentReport.find({}).sort({ createdAt: -1 }).limit(5);
    
    console.log(`📊 Found ${reports.length} incident reports\n`);

    if (reports.length === 0) {
      console.log('No incident reports found. Create one by:');
      console.log('1. Login as user (test@example.com / password123)');
      console.log('2. Go to Emergency page');
      console.log('3. Capture a photo and submit\n');
      await mongoose.connection.close();
      return;
    }

    reports.forEach((report, index) => {
      console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
      console.log(`Report ${index + 1}:`);
      console.log(`ID: ${report._id}`);
      console.log(`Status: ${report.status}`);
      console.log(`Created: ${report.createdAt.toLocaleString()}`);
      console.log(`Alert Number: ${report.alertNumber || 'N/A'}`);
      
      if (report.photo) {
        console.log(`\nPhoto Information:`);
        console.log(`  Format: ${report.photo.format}`);
        console.log(`  Size: ${(report.photo.size / 1024).toFixed(1)} KB`);
        console.log(`  Captured: ${report.photo.captureTimestamp.toLocaleString()}`);
        console.log(`  Source: ${report.photo.source}`);
        
        // Check if photo data is encrypted
        const isEncrypted = report.photo.imageData.includes(':');
        console.log(`  Encrypted: ${isEncrypted ? '✅ Yes' : '❌ No'}`);
        
        if (isEncrypted) {
          // Try to decrypt
          try {
            const decrypted = decryptData(report.photo.imageData);
            const isValidBase64 = decrypted.startsWith('data:image/');
            console.log(`  Decryption: ${isValidBase64 ? '✅ Success' : '❌ Failed'}`);
            console.log(`  Decrypted Length: ${decrypted.length} chars`);
          } catch (error) {
            console.log(`  Decryption: ❌ Error - ${error.message}`);
          }
        }
      } else {
        console.log(`\n❌ No photo data`);
      }
      
      if (report.location) {
        console.log(`\nLocation:`);
        console.log(`  Coordinates: ${report.location.coordinates[1]}, ${report.location.coordinates[0]}`);
        console.log(`  Accuracy: ±${report.location.accuracy}m`);
      }
      
      console.log(`\nNotifications:`);
      console.log(`  Authorities: ${report.notifications.authorities.sent ? '✅ Sent' : '❌ Not Sent'}`);
      if (report.notifications.authorities.error) {
        console.log(`    Error: ${report.notifications.authorities.error}`);
      }
      console.log(`  Contacts: ${report.notifications.contacts.filter(c => c.sent).length}/${report.notifications.contacts.length} sent`);
      
      console.log('');
    });

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    await mongoose.connection.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkReports();
