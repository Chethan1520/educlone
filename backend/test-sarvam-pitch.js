const axios = require('axios');

// Test script to verify Sarvam pitch functionality
async function testSarvamPitch() {
  const apiKey = process.env.SARVAM_API_KEY;
  
  if (!apiKey) {
    console.error('SARVAM_API_KEY environment variable is not set');
    return;
  }
  
  // Test different pitch values
  const pitchValues = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75];
  const testText = "Welcome to Sarvam AI text to speech service!";
  
  console.log('Testing Sarvam pitch functionality...\n');
  
  for (const pitch of pitchValues) {
    console.log(`Testing pitch value: ${pitch}`);
    
    try {
      const response = await axios.post('https://api.sarvam.ai/text-to-speech', {
        text: testText,
        target_language_code: 'en-IN',
        speaker: 'anushka',
        model: 'bulbul:v2',
        pitch: pitch
      }, {
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json'
        },
        responseType: 'json'
      });
      
      if (response.data && (response.data.audio || (response.data.audios && response.data.audios[0]))) {
        console.log(`✓ Successfully generated speech with pitch ${pitch}`);
      } else {
        console.log(`✗ Unexpected response format for pitch ${pitch}`);
        console.log('Response:', response.data);
      }
    } catch (error) {
      console.log(`✗ Failed to generate speech with pitch ${pitch}`);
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
  
  console.log('\nPitch testing completed.');
}

// Run the test
testSarvamPitch().catch(console.error);