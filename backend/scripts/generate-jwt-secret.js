#!/usr/bin/env node

/**
 * Generate a secure JWT secret for production use
 * 
 * Usage: node scripts/generate-jwt-secret.js
 */

const crypto = require('crypto');

// Generate a 32-byte (256-bit) random string
const secret = crypto.randomBytes(32).toString('hex');

console.log('\n==============================================');
console.log('🔐 JWT Secret Generator');
console.log('==============================================\n');
console.log('Your secure JWT secret:');
console.log('\n' + secret + '\n');
console.log('Copy this value and use it for JWT_SECRET in:');
console.log('  - Render environment variables');
console.log('  - Local .env file (for development)');
console.log('\n⚠️  Keep this secret secure and never commit it to Git!');
console.log('==============================================\n');
