const axios = require('axios');

// Test script to verify Sarvam preprocessing functionality
async function testSarvamPreprocessing() {
  const apiKey = process.env.SARVAM_API_KEY;
  
  if (!apiKey) {
    console.error('SARVAM_API_KEY environment variable is not set');
    return;
  }
  
  // Test text with numbers, dates, and mixed language
  const testText = "Welcome to Sarvam AI! Today is 25th December, 2024. The price is Rs. 1,00,000.";
  
  console.log('Testing Sarvam preprocessing functionality...\n');
  
  // Test with preprocessing enabled
  console.log('Testing with preprocessing enabled:');
  try {
    const response = await axios.post('https://api.sarvam.ai/text-to-speech', {
      text: testText,
      target_language_code: 'en-IN',
      speaker: 'anushka',
      model: 'bulbul:v2',
      enable_preprocessing: true
    }, {
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json'
      },
      responseType: 'json'
    });
    
    if (response.data && (response.data.audio || (response.data.audios && response.data.audios[0]))) {
      console.log('✓ Successfully generated speech with preprocessing enabled');
    } else {
      console.log('✗ Unexpected response format with preprocessing enabled');
      console.log('Response:', response.data);
    }
  } catch (error) {
    console.log('✗ Failed to generate speech with preprocessing enabled');
    if (error.response) {
      console.log(`  Status: ${error.response.status}`);
      console.log(`  Error: ${JSON.stringify(error.response.data)}`);
    } else {
      console.log(`  Error: ${error.message}`);
    }
  }
  
  // Add a small delay between requests
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Test with preprocessing disabled
  console.log('\nTesting with preprocessing disabled:');
  try {
    const response = await axios.post('https://api.sarvam.ai/text-to-speech', {
      text: testText,
      target_language_code: 'en-IN',
      speaker: 'anushka',
      model: 'bulbul:v2',
      enable_preprocessing: false
    }, {
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json'
      },
      responseType: 'json'
    });
    
    if (response.data && (response.data.audio || (response.data.audios && response.data.audios[0]))) {
      console.log('✓ Successfully generated speech with preprocessing disabled');
    } else {
      console.log('✗ Unexpected response format with preprocessing disabled');
      console.log('Response:', response.data);
    }
  } catch (error) {
    console.log('✗ Failed to generate speech with preprocessing disabled');
    if (error.response) {
      console.log(`  Status: ${error.response.status}`);
      console.log(`  Error: ${JSON.stringify(error.response.data)}`);
    } else {
      console.log(`  Error: ${error.message}`);
    }
  }
  
  console.log('\nPreprocessing testing completed.');
}

// Run the test
testSarvamPreprocessing().catch(console.error);