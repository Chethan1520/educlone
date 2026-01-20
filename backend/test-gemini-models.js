const axios = require('axios');
require('dotenv').config();

// Test different Gemini model names
async function testGeminiModels() {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  
  if (!GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set');
    return;
  }

  // List of official current model names to try
  const modelsToTest = [
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-2.0-flash-lite',
    'gemini-2.0-pro-exp',
    'gemini-1.5-pro-001'
  ];

  for (const model of modelsToTest) {
    console.log(`\nTesting model: ${model}`);
    console.log('='.repeat(50));
    
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
      
      const body = {
        contents: [
          {
            parts: [
              { text: 'Hello, respond with just "OK" if you can see this.' }
            ]
          }
        ]
      };

      const response = await axios.post(url, body, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 10000 // 10 second timeout
      });

      console.log(`✓ SUCCESS: ${model} - Status: ${response.status}`);
      if (response.data && response.data.candidates && response.data.candidates[0]) {
        const text = response.data.candidates[0].content?.parts?.[0]?.text || 'No text';
        console.log(`Response: ${text.trim()}`);
      }
      
    } catch (error) {
      console.log(`✗ FAILED: ${model} - ${error.message}`);
      if (error.response) {
        console.log(`  Status: ${error.response.status}`);
        if (error.response.data && error.response.data.error) {
          console.log(`  Error: ${error.response.data.error.message || JSON.stringify(error.response.data.error)}`);
        }
      }
    }
  }
}

testGeminiModels();