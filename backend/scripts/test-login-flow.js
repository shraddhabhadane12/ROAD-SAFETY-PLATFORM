require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const axios = require('axios');

const API_URL = 'http://localhost:5000';

async function testLoginFlow() {
  console.log('🧪 Testing Login Flow\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 1: Regular User Login
  console.log('Test 1: Regular User Login');
  console.log('Email: test@example.com');
  console.log('Password: password123\n');
  
  try {
    const userResponse = await axios.post(`${API_URL}/api/auth/login`, {
      email: 'test@example.com',
      password: 'password123'
    });
    
    console.log('✅ SUCCESS');
    console.log('Token:', userResponse.data.token.substring(0, 50) + '...');
    console.log('User:', JSON.stringify(userResponse.data.user, null, 2));
  } catch (error) {
    console.log('❌ FAILED');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Error:', error.message);
    }
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 2: Authority User Login
  console.log('Test 2: Authority User Login');
  console.log('Email: authority@emergencyqr.com');
  console.log('Password: Authority@123\n');
  
  try {
    const authResponse = await axios.post(`${API_URL}/api/auth/authority/login`, {
      email: 'authority@emergencyqr.com',
      password: 'Authority@123'
    });
    
    console.log('✅ SUCCESS');
    console.log('Token:', authResponse.data.token.substring(0, 50) + '...');
    console.log('Authority:', JSON.stringify(authResponse.data.authority, null, 2));
  } catch (error) {
    console.log('❌ FAILED');
    if (error.response) {
      console.log('Status:', error.response.status);
      console.log('Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('Error:', error.message);
    }
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 3: Wrong Password
  console.log('Test 3: Wrong Password (Should Fail)');
  console.log('Email: test@example.com');
  console.log('Password: wrongpassword\n');
  
  try {
    await axios.post(`${API_URL}/api/auth/login`, {
      email: 'test@example.com',
      password: 'wrongpassword'
    });
    console.log('❌ UNEXPECTED SUCCESS - Should have failed!');
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.log('✅ CORRECTLY REJECTED');
      console.log('Error:', JSON.stringify(error.response.data, null, 2));
    } else {
      console.log('❌ UNEXPECTED ERROR');
      console.log('Error:', error.message);
    }
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Test 4: CORS Check
  console.log('Test 4: CORS Headers Check\n');
  
  try {
    const response = await axios.post(`${API_URL}/api/auth/login`, {
      email: 'test@example.com',
      password: 'password123'
    }, {
      headers: {
        'Origin': 'http://localhost:5173'
      }
    });
    
    console.log('✅ CORS Working');
    console.log('Access-Control-Allow-Origin:', response.headers['access-control-allow-origin'] || 'Not set');
  } catch (error) {
    console.log('❌ CORS Issue');
    console.log('Error:', error.message);
  }

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  console.log('✅ All tests completed!\n');
}

testLoginFlow();
