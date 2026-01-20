const axios = require('axios');
require('dotenv').config();

// Test the Gemini API directly
async function testGeminiAPI() {
  try {
    const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
    console.log('GEMINI_API_KEY exists:', !!GEMINI_API_KEY);
    console.log('GEMINI_API_KEY starts with:', GEMINI_API_KEY ? GEMINI_API_KEY.substring(0, 20) + '...' : 'N/A');
    
    if (!GEMINI_API_KEY) {
      console.error('GEMINI_API_KEY is not set');
      return;
    }

    const model = 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
    
    console.log('Testing Gemini API URL:', url.replace(GEMINI_API_KEY, 'HIDDEN_KEY'));
    
    const body = {
      contents: [
        {
          parts: [
            { text: 'Hello, how are you?' }
          ]
        }
      ]
    };

    const response = await axios.post(url, body, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });

    console.log('Gemini API response status:', response.status);
    console.log('Gemini API response data:', JSON.stringify(response.data, null, 2));
    
  } catch (error) {
    console.error('Gemini API test error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

testGeminiAPI();