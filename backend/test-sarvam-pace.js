const axios = require('axios');

// Test script to verify Sarvam pace functionality
async function testSarvamPace() {
  const apiKey = process.env.SARVAM_API_KEY;
  
  if (!apiKey) {
    console.error('SARVAM_API_KEY environment variable is not set');
    return;
  }
  
  // Test different pace values
  const paceValues = [0.3, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
  const testText = "Welcome to Sarvam AI text to speech service!";
  
  console.log('Testing Sarvam pace functionality...\n');
  
  for (const pace of paceValues) {
    console.log(`Testing pace value: ${pace}`);
    
    try {
      const response = await axios.post('https://api.sarvam.ai/text-to-speech', {
        text: testText,
        target_language_code: 'en-IN',
        speaker: 'anushka',
        model: 'bulbul:v2',
        pace: pace
      }, {
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json'
        },
        responseType: 'json'
      });
      
      if (response.data && (response.data.audio || (response.data.audios && response.data.audios[0]))) {
        console.log(`✓ Successfully generated speech with pace ${pace}`);
      } else {
        console.log(`✗ Unexpected response format for pace ${pace}`);
        console.log('Response:', response.data);
      }
    } catch (error) {
      console.log(`✗ Failed to generate speech with pace ${pace}`);
      if (error.response) {
        console.log(`  Status: ${error.response.status}`);
        console.log(`  Error: ${JSON.stringify(error.response.data)}`);
      } else {
        console.log(`  Error: ${error.message}`);
      }
    }
    
    // Add a small delay between requests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\nPace testing completed.');
}

// Run the test
testSarvamPace().catch(console.error);