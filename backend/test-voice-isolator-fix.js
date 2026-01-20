const fs = require('fs');
const path = require('path');
const { isolateVoice } = require('./services/voiceIsolatorService');

// Test the voice isolator fix
async function testVoiceIsolatorFix() {
  try {
    console.log('Testing voice isolator fix...');
    
    // Check if ELEVENLABS_API_KEY is set
    if (!process.env.ELEVENLABS_API_KEY) {
      console.log('ELEVENLABS_API_KEY is not set. Please set it in your environment variables.');
      return;
    }
    
    // Create a small test buffer (simulating an audio file)
    const testBuffer = Buffer.from('RIFF$\0\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0D\xac\0\0\x88X\x01\0\x02\0\x10\0data\0\0\0\0');
    
    console.log('Calling isolateVoice with test buffer...');
    const result = await isolateVoice(testBuffer, 'audio/wav', 'test.wav');
    
    console.log('Voice isolation completed successfully!');
    console.log('Result type:', typeof result);
    console.log('Result length:', result.length);
  } catch (error) {
    console.error('Error in voice isolator test:', error.message);
  }
}

// Run the test
testVoiceIsolatorFix();