const axios = require('axios');

// Test script to verify Sarvam loudness functionality
async function testSarvamLoudness() {
  const apiKey = process.env.SARVAM_API_KEY;
  
  if (!apiKey) {
    console.error('SARVAM_API_KEY environment variable is not set');
    return;
  }
  
  // Test different loudness values
  const loudnessValues = [0.1, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0];
  const testText = "Welcome to Sarvam AI text to speech service!";
  
  console.log('Testing Sarvam loudness functionality...\n');
  
  for (const loudness of loudnessValues) {
    console.log(`Testing loudness value: ${loudness}`);
    
    try {
      const response = await axios.post('https://api.sarvam.ai/text-to-speech', {
        text: testText,
        target_language_code: 'en-IN',
        speaker: 'anushka',
        model: 'bulbul:v2',
        loudness: loudness
      }, {
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json'
        },
        responseType: 'json'
      });
      
      if (response.data && (response.data.audio || (response.data.audios && response.data.audios[0]))) {
        console.log(`✓ Successfully generated speech with loudness ${loudness}`);
      } else {
        console.log(`✗ Unexpected response format for loudness ${loudness}`);
        console.log('Response:', response.data);
      }
    } catch (error) {
      console.log(`✗ Failed to generate speech with loudness ${loudness}`);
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
  
  console.log('\nLoudness testing completed.');
}

// Run the test
testSarvamLoudness().catch(console.error);