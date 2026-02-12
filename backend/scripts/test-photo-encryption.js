require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { encryptData, decryptData } = require('../services/incidentReport');

console.log('🔐 Testing Photo Encryption/Decryption\n');

// Test with a sample base64 image (1x1 red pixel PNG)
const sampleBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==';

console.log('Original Data Length:', sampleBase64.length);
console.log('Original Data (first 50 chars):', sampleBase64.substring(0, 50) + '...\n');

// Encrypt
console.log('Encrypting...');
const encrypted = encryptData(sampleBase64);
console.log('Encrypted Data Length:', encrypted.length);
console.log('Encrypted Data (first 50 chars):', encrypted.substring(0, 50) + '...\n');

// Decrypt
console.log('Decrypting...');
const decrypted = decryptData(encrypted);
console.log('Decrypted Data Length:', decrypted.length);
console.log('Decrypted Data (first 50 chars):', decrypted.substring(0, 50) + '...\n');

// Verify
if (sampleBase64 === decrypted) {
  console.log('✅ SUCCESS: Encryption and decryption working correctly!');
  console.log('✅ Original and decrypted data match perfectly.\n');
} else {
  console.log('❌ FAILURE: Data mismatch after encryption/decryption!');
  console.log('Original length:', sampleBase64.length);
  console.log('Decrypted length:', decrypted.length);
  console.log('\nThis indicates a problem with the encryption/decryption process.\n');
}

// Test with null/undefined
console.log('Testing edge cases...');
const nullEncrypted = encryptData(null);
const nullDecrypted = decryptData(null);
console.log('Null handling:', nullEncrypted === null && nullDecrypted === null ? '✅ PASS' : '❌ FAIL');

const undefinedEncrypted = encryptData(undefined);
const undefinedDecrypted = decryptData(undefined);
console.log('Undefined handling:', undefinedEncrypted === undefined && undefinedDecrypted === undefined ? '✅ PASS' : '❌ FAIL');

console.log('\n✅ All encryption tests completed!');
