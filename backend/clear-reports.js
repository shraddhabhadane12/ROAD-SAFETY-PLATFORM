const mongoose = require('mongoose');
const EmergencyAlert = require('./models/EmergencyAlert');
const IncidentReport = require('./models/IncidentReport');

// Hardcoded URI based on .env
const MONGO_URI = 'mongodb://localhost:27017/emergencyqr';

const clearReports = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        const alertResult = await EmergencyAlert.deleteMany({});
        console.log(`Deleted ${alertResult.deletedCount} Emergency Alerts`);

        const reportResult = await IncidentReport.deleteMany({});
        console.log(`Deleted ${reportResult.deletedCount} Incident Reports`);

        console.log('-----------------------------------');
        console.log('ALL ACCIDENT REPORTS CLEARED');
        console.log('-----------------------------------');

        await mongoose.disconnect();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

clearReports();
