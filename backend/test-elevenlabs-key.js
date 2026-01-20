const axios = require('axios');

async function testElevenLabsKey() {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      console.log('ELEVENLABS_API_KEY is not set');
      return;
    }
    
    console.log('Testing ElevenLabs API key...');
    
    // Test the API key with a simple request to get voices
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': apiKey
      }
    });
    
    console.log('API key is valid');
    console.log('Number of voices available:', response.data.voices.length);
  } catch (error) {
    console.error('API key test failed:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    }
  }
}

testElevenLabsKey();