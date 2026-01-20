#!/usr/bin/env node

/**
 * Create a test user for STT testing
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

const TEST_USER = {
  name: 'Test User',
  email: 'testuser@test.com',
  password: 'test123456'
};

async function createTestUser() {
  try {
    console.log('🔐 Creating test user for STT testing...');
    console.log(`Name: ${TEST_USER.name}`);
    console.log(`Email: ${TEST_USER.email}`);
    console.log(`Password: ${TEST_USER.password}`);
    
    const response = await axios.post(`${BASE_URL}/auth/register`, TEST_USER);
    
    if (response.data && response.data.token) {
      console.log('✅ Test user created successfully!');
      console.log('Token:', response.data.token);
      return response.data.token;
    } else {
      throw new Error('No token received');
    }
  } catch (error) {
    if (error.response && error.response.status === 400 && error.response.data.message.includes('already exists')) {
      console.log('ℹ️  Test user already exists, attempting to login...');
      return await loginTestUser();
    } else {
      console.error('❌ Failed to create test user:');
      if (error.response) {
        console.error('Status:', error.response.status);
        console.error('Data:', error.response.data);
      } else {
        console.error('Error:', error.message);
      }
      return null;
    }
  }
}

async function loginTestUser() {
  try {
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      email: TEST_USER.email,
      password: TEST_USER.password
    });
    
    if (response.data && response.data.token) {
      console.log('✅ Test user login successful!');
      return response.data.token;
    } else {
      throw new Error('No token received');
    }
  } catch (error) {
    console.error('❌ Failed to login test user:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    return null;
  }
}

if (require.main === module) {
  createTestUser().then(token => {
    if (token) {
      console.log('\n🎉 Test user ready! You can now run STT tests with this token.');
      console.log('\nTo test STT features, you can now use:');
      console.log('- Email:', TEST_USER.email);
      console.log('- Password:', TEST_USER.password);
    } else {
      console.log('\n❌ Failed to create/login test user');
    }
  });
}

module.exports = { createTestUser, loginTestUser, TEST_USER };