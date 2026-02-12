#!/usr/bin/env node

/**
 * Pre-Deployment Verification Script
 * 
 * Checks if the backend is ready for Render deployment
 * 
 * Usage: node scripts/verify-deployment-ready.js
 */

const fs = require('fs');
const path = require('path');

console.log('\n==============================================');
console.log('🔍 EmergencyQR Backend Deployment Verification');
console.log('==============================================\n');

let allChecksPass = true;

// Check 1: package.json exists and has required scripts
console.log('✓ Checking package.json...');
try {
  const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  
  if (!packageJson.scripts || !packageJson.scripts.start) {
    console.log('  ❌ Missing "start" script in package.json');
    allChecksPass = false;
  } else if (packageJson.scripts.start !== 'node server.js') {
    console.log('  ⚠️  Start script is not "node server.js"');
  } else {
    console.log('  ✅ Start script configured correctly');
  }
  
  // Check dependencies
  const requiredDeps = ['express', 'mongoose', 'jsonwebtoken', 'bcrypt', 'twilio', 'qrcode', 'cors', 'dotenv'];
  const missingDeps = requiredDeps.filter(dep => !packageJson.dependencies || !packageJson.dependencies[dep]);
  
  if (missingDeps.length > 0) {
    console.log(`  ❌ Missing dependencies: ${missingDeps.join(', ')}`);
    allChecksPass = false;
  } else {
    console.log('  ✅ All required dependencies present');
  }
} catch (error) {
  console.log('  ❌ Error reading package.json:', error.message);
  allChecksPass = false;
}

// Check 2: server.js exists
console.log('\n✓ Checking server.js...');
if (fs.existsSync(path.join(__dirname, '..', 'server.js'))) {
  console.log('  ✅ server.js exists');
} else {
  console.log('  ❌ server.js not found');
  allChecksPass = false;
}

// Check 3: .env.example exists
console.log('\n✓ Checking .env.example...');
if (fs.existsSync(path.join(__dirname, '..', '.env.example'))) {
  console.log('  ✅ .env.example exists');
  
  // Check for required variables
  const envExample = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8');
  const requiredVars = ['MONGODB_URI', 'JWT_SECRET', 'TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_PHONE_NUMBER'];
  const missingVars = requiredVars.filter(v => !envExample.includes(v));
  
  if (missingVars.length > 0) {
    console.log(`  ⚠️  Missing variables in .env.example: ${missingVars.join(', ')}`);
  } else {
    console.log('  ✅ All required variables documented');
  }
} else {
  console.log('  ❌ .env.example not found');
  allChecksPass = false;
}

// Check 4: .gitignore exists and excludes .env
console.log('\n✓ Checking .gitignore...');
if (fs.existsSync(path.join(__dirname, '..', '.gitignore'))) {
  const gitignore = fs.readFileSync(path.join(__dirname, '..', '.gitignore'), 'utf8');
  if (gitignore.includes('.env')) {
    console.log('  ✅ .env is excluded from Git');
  } else {
    console.log('  ⚠️  .env should be added to .gitignore');
  }
} else {
  console.log('  ⚠️  .gitignore not found');
}

// Check 5: Required route files exist
console.log('\n✓ Checking route files...');
const requiredRoutes = ['auth.js', 'profile.js', 'qr.js', 'alert.js', 'dashboard.js'];
const routesDir = path.join(__dirname, '..', 'routes');

if (fs.existsSync(routesDir)) {
  const missingRoutes = requiredRoutes.filter(route => !fs.existsSync(path.join(routesDir, route)));
  
  if (missingRoutes.length > 0) {
    console.log(`  ❌ Missing route files: ${missingRoutes.join(', ')}`);
    allChecksPass = false;
  } else {
    console.log('  ✅ All route files present');
  }
} else {
  console.log('  ❌ routes directory not found');
  allChecksPass = false;
}

// Check 6: Required model files exist
console.log('\n✓ Checking model files...');
const requiredModels = ['User.js', 'MedicalProfile.js', 'QRCode.js', 'EmergencyAlert.js'];
const modelsDir = path.join(__dirname, '..', 'models');

if (fs.existsSync(modelsDir)) {
  const missingModels = requiredModels.filter(model => !fs.existsSync(path.join(modelsDir, model)));
  
  if (missingModels.length > 0) {
    console.log(`  ❌ Missing model files: ${missingModels.join(', ')}`);
    allChecksPass = false;
  } else {
    console.log('  ✅ All model files present');
  }
} else {
  console.log('  ❌ models directory not found');
  allChecksPass = false;
}

// Check 7: Database config exists
console.log('\n✓ Checking database configuration...');
if (fs.existsSync(path.join(__dirname, '..', 'config', 'db.js'))) {
  console.log('  ✅ Database configuration exists');
} else {
  console.log('  ❌ config/db.js not found');
  allChecksPass = false;
}

// Check 8: Middleware exists
console.log('\n✓ Checking middleware...');
if (fs.existsSync(path.join(__dirname, '..', 'middleware', 'auth.js'))) {
  console.log('  ✅ Authentication middleware exists');
} else {
  console.log('  ❌ middleware/auth.js not found');
  allChecksPass = false;
}

// Check 9: SMS service exists
console.log('\n✓ Checking SMS service...');
if (fs.existsSync(path.join(__dirname, '..', 'services', 'sms.js'))) {
  console.log('  ✅ SMS service exists');
} else {
  console.log('  ❌ services/sms.js not found');
  allChecksPass = false;
}

// Final summary
console.log('\n==============================================');
if (allChecksPass) {
  console.log('✅ ALL CHECKS PASSED!');
  console.log('\nYour backend is ready for Render deployment.');
  console.log('\nNext steps:');
  console.log('1. Generate JWT secret: node scripts/generate-jwt-secret.js');
  console.log('2. Follow RENDER_DEPLOYMENT_GUIDE.md');
  console.log('3. Deploy to Render');
} else {
  console.log('❌ SOME CHECKS FAILED');
  console.log('\nPlease fix the issues above before deploying.');
}
console.log('==============================================\n');

process.exit(allChecksPass ? 0 : 1);
