const mongoose = require('mongoose');
const User = require('./models/User');

// Hardcoded URI based on .env
const MONGO_URI = 'mongodb://localhost:27017/emergencyqr';

const createAuthority = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Connected to MongoDB');

        const email = 'admin@authority.com';
        const password = 'admin123';

        let user = await User.findOne({ email });

        if (user) {
            console.log('Authority user already exists');
            // Ensure role is authority
            if (user.role !== 'authority') {
                user.role = 'authority';
                await user.save();
                console.log('Updated user role to authority');
            } else {
                // If we want to reset password we could, but for now just report existence
                // To be safe, let's update password explicitly to ensure it matches
                user.password = password;
                await user.save();
                console.log('Reset password to ensure access');
            }
        } else {
            user = new User({
                name: 'Authority Admin',
                email,
                password,
                phone: '9999999999', // Dummy phone
                role: 'authority'
            });
            await user.save();
            console.log('Created new authority user');
        }

        console.log('-----------------------------------');
        console.log('AUTHORITY CREDENTIALS:');
        console.log(`Email: ${email}`);
        console.log(`Password: ${password}`);
        console.log('-----------------------------------');

        await mongoose.disconnect();
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
};

createAuthority();
