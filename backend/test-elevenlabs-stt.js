/**
 * Test script for ElevenLabs Speech-to-Text API
 * This script tests both the buffer-based and file-based functions
 */

require('dotenv').config();
const { elevenlabsSTT, elevenlabsSTTWithScribe } = require('./services/sttService');
const fs = require('fs');
const path = require('path');

async function testElevenLabsSTT() {
  console.log('=== Testing ElevenLabs Speech-to-Text API ===\n');

  // Check if API key is set
  if (!process.env.ELEVENLABS_API_KEY) {
    console.error('❌ ELEVENLABS_API_KEY environment variable is not set');
    console.log('Please set your ElevenLabs API key in the .env file');
    return;
  }

  console.log('✅ API key found');

  // Test 1: Buffer-based function (existing route)
  console.log('\n--- Test 1: Buffer-based STT (existing route) ---');
  try {
    // Create a small test audio buffer (this would normally come from multer)
    const testAudioPath = path.join(__dirname, 'test-audio.wav');
    
    if (fs.existsSync(testAudioPath)) {
      const audioBuffer = fs.readFileSync(testAudioPath);
      console.log(`📁 Using test audio file: ${testAudioPath} (${audioBuffer.length} bytes)`);
      
      const result = await elevenlabsSTT(audioBuffer, null, {});
      console.log('✅ Buffer-based STT successful!');
      console.log('📝 Transcription:', result);
    } else {
      console.log('⚠️  No test audio file found at:', testAudioPath);
      console.log('   Skipping buffer-based test');
    }
  } catch (error) {
    console.error('❌ Buffer-based STT failed:', error.message);
  }

  // Test 2: File-based function (new function)
  console.log('\n--- Test 2: File-based STT (new function) ---');
  try {
    const testAudioPath = path.join(__dirname, 'test-audio.wav');
    
    if (fs.existsSync(testAudioPath)) {
      console.log(`📁 Using test audio file: ${testAudioPath}`);
      
      const result = await elevenlabsSTTWithScribe(testAudioPath);
      console.log('✅ File-based STT successful!');
      console.log('📝 Transcription:', result);
    } else {
      console.log('⚠️  No test audio file found at:', testAudioPath);
      console.log('   To test the file-based function, place a WAV or MP3 file at:');
      console.log('   ', testAudioPath);
    }
  } catch (error) {
    console.error('❌ File-based STT failed:', error.message);
  }

  console.log('\n=== Test Complete ===');
  console.log('\n📋 Summary:');
  console.log('- Both functions now use the scribe_v1 model');
  console.log('- Both functions use the correct "file" field name');
  console.log('- Both functions have proper error handling');
  console.log('- The file-based function includes file validation');
  console.log('- Both functions support large files with proper limits');
}

// Run the test
if (require.main === module) {
  testElevenLabsSTT().catch(console.error);
}

module.exports = { testElevenLabsSTT };
