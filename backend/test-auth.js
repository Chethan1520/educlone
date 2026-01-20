// Test script to verify authentication endpoints
const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testRegistration() {
  try {
    console.log('Testing user registration...');
    
    const testUser = {
      name: 'Test User',
      email: 'test@example.com',
      password: 'testpass123'
    };

    const response = await axios.post(`${API_BASE}/auth/register`, testUser);
    console.log('Registration successful:', {
      status: response.status,
      user: response.data.user,
      hasToken: !!response.data.token
    });
    
    return response.data.token;
  } catch (error) {
    console.error('Registration failed:', {
      status: error.response?.status,
      message: error.response?.data?.message || error.message
    });
    return null;
  }
}

async function testLogin() {
  try {
    console.log('Testing user login...');
    
    const loginData = {
      email: 'test@example.com',
      password: 'testpass123'
    };

    const response = await axios.post(`${API_BASE}/auth/login`, loginData);
    console.log('Login successful:', {
      status: response.status,
      user: response.data.user,
      hasToken: !!response.data.token
    });
    
    return response.data.token;
  } catch (error) {
    console.error('Login failed:', {
      status: error.response?.status,
      message: error.response?.data?.message || error.message
    });
    return null;
  }
}

async function testVerifyToken(token) {
  try {
    console.log('Testing token verification...');
    
    const response = await axios.get(`${API_BASE}/auth/verify`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('Token verification successful:', {
      status: response.status,
      user: response.data
    });
  } catch (error) {
    console.error('Token verification failed:', {
      status: error.response?.status,
      message: error.response?.data?.message || error.message
    });
  }
}

async function runTests() {
  console.log('Starting authentication tests...\n');
  
  // Test registration
  const token = await testRegistration();
  console.log('');
  
  if (token) {
    // Test token verification
    await testVerifyToken(token);
    console.log('');
  }
  
  // Test login
  await testLogin();
  
  console.log('\nTests completed!');
}

// Run if server is available
runTests().catch(error => {
  console.error('Test suite failed:', error.message);
  console.log('\nMake sure the server is running on localhost:5000');
});