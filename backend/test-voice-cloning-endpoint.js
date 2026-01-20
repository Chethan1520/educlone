const axios = require('axios');

async function testVoiceCloningEndpoint() {
  try {
    console.log('Testing voice cloning endpoint with test mode...');
    
    // Test the endpoint with test mode enabled
    const response = await axios.post('http://localhost:5000/api/voice-cloning/clone', {
      test_mode: 'true'
    }, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 5000
    });
    
    console.log('Response:', response.data);
    console.log('Test completed successfully!');
  } catch (error) {
    console.error('Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
    } else if (error.request) {
      console.error('No response received:', error.request);
    } else {
      console.error('Error:', error.message);
    }
  }
}

testVoiceCloningEndpoint();