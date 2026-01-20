// Simple test for the voice cloning service test mode
const { cloneVoice, isFreeTierKey } = require('./services/voiceCloningService');

async function testVoiceCloningService() {
  console.log('Testing voice cloning service test mode...');
  
  // Test isFreeTierKey function
  console.log('Free tier detection:');
  console.log('- Your API key is free tier:', isFreeTierKey(process.env.ELEVENLABS_API_KEY));
  
  // Test cloneVoice with test mode
  console.log('\nTesting cloneVoice with test mode...');
  try {
    const result = await cloneVoice(null, null, true);
    console.log('- Test mode result:', result);
    console.log('- Test successful!');
  } catch (error) {
    console.error('- Test failed:', error.message);
  }
}

testVoiceCloningService();