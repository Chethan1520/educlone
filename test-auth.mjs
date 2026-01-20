import axios from 'axios';

// Simple test script to authenticate and get a token
async function testAuth() {
  try {
    console.log('Testing authentication...');
    
    // You'll need to register a user first or use existing credentials
    // For this test, we'll try to register a new user
    const registerResponse = await axios.post('http://localhost:5000/api/auth/register', {
      email: 'test@example.com',
      password: 'testpassword123',
      name: 'Test User'
    });
    
    console.log('Registration successful:', registerResponse.data);
    
    // Now login to get a token
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      email: 'test@example.com',
      password: 'testpassword123'
    });
    
    console.log('Login successful:', loginResponse.data);
    console.log('Token:', loginResponse.data.token);
    
  } catch (error) {
    console.error('Error testing authentication:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Message:', error.message);
    }
  }
}

// Run the test
testAuth();