const axios = require('axios');
require('dotenv').config();

// Test Gemini API with rate limiting consideration
async function testGeminiWithDelay() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  
  if (!GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set');
    return;
  }

  console.log('Testing Gemini API with delay...');
  
  try {
    // Wait a bit first
    console.log('Waiting 5 seconds before testing...');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const model = 'gemini-2.5-flash'; // Using a current official model
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
    
    const body = {
      contents: [
        {
          parts: [
            { text: 'Explain how speech-to-text technology works in simple terms.' }
          ]
        }
      ]
    };

    console.log('Making request to Gemini API...');
    const response = await axios.post(url, body, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 60000 // 60 second timeout
    });

    console.log(`✓ SUCCESS: Status ${response.status}`);
    if (response.data && response.data.candidates && response.data.candidates[0]) {
      const text = response.data.candidates[0].content?.parts?.[0]?.text || 'No text';
      console.log(`Response: ${text.substring(0, 200)}...`);
    }
    
  } catch (error) {
    console.log(`✗ FAILED: ${error.message}`);
    if (error.response) {
      console.log(`Status: ${error.response.status}`);
      console.log(`Status Text: ${error.response.statusText}`);
      if (error.response.data) {
        console.log(`Error Data:`, JSON.stringify(error.response.data, null, 2));
      }
    }
    if (error.code) {
      console.log(`Error Code: ${error.code}`);
    }
  }
}

testGeminiWithDelay();