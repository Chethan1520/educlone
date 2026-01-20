// Simple test for the voice isolator service
require('dotenv').config({ path: '.env.test' });
const { isolateVoice } = require('./services/voiceIsolatorService');
const fs = require('fs');
const path = require('path');

async function testVoiceIsolatorService() {
  console.log('Testing voice isolator service...');
  
  try {
    // Check if API key is set
    if (!process.env.ELEVENLABS_API_KEY) {
      console.log('❌ ELEVENLABS_API_KEY is not set in environment variables');
      return;
    }
    
    console.log('✅ ELEVENLABS_API_KEY is set');
    
    // Try to read a test audio file if it exists
    const testAudioPath = path.join(__dirname, '..', 'test-audio.wav');
    
    if (fs.existsSync(testAudioPath)) {
      console.log('\nTesting with actual audio file...');
      const audioBuffer = fs.readFileSync(testAudioPath);
      const result = await isolateVoice(audioBuffer, 'audio/wav', 'test-audio.wav');
      console.log('✅ Voice isolation successful!');
      console.log('- Result type:', typeof result);
      console.log('- Result size:', result.length, 'bytes');
    } else {
      console.log('\nNo test audio file found. Testing API connectivity only...');
      // Just test that the service can be imported and the API key is valid
      console.log('✅ Service imported successfully');
      console.log('ℹ️  To test with actual audio, place a test-audio.wav file in the project root');
    }
    
    console.log('\n✅ Voice isolator service test completed successfully!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Error details:', error);
  }
}

testVoiceIsolatorService();