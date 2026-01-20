// Diagnostic script for voice cloning issues
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const fs = require("fs");
const path = require("path");

console.log('=== Voice Cloning Diagnostic ===\n');

// Check API Key
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ ERROR: ELEVENLABS_API_KEY is not set');
  process.exit(1);
}

console.log('✅ API Key is set');

// Initialize ElevenLabs Client
let client;
try {
  client = new ElevenLabsClient({ apiKey });
  console.log('✅ Client initialized successfully');
} catch (error) {
  console.log('❌ ERROR: Failed to initialize client');
  console.log('Error:', error.message);
  process.exit(1);
}

async function testVoiceCloning() {
  try {
    console.log('\n--- Testing Voice Cloning ---');
    
    // Try to list voices first to ensure API is working
    console.log('Testing API connectivity by listing voices...');
    const voices = await client.voices.getAll();
    console.log('✅ API connectivity test passed');
    console.log('Total voices available:', voices.voices.length);
    
    // Test voice cloning with a simple name
    console.log('\nTesting voice cloning with name "Arun"...');
    
    // Create a simple test audio buffer (this is just for testing the API)
    // In a real scenario, you would use an actual voice sample
    const testAudioBuffer = Buffer.from('RIFF$\0\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0D\xac\0\0\x88X\x01\0\x02\0\x10\0data\0\0\0\0', 'binary');
    
    // Write to temporary file
    const tempDir = require('os').tmpdir();
    const tempFilePath = path.join(tempDir, `test_audio_${Date.now()}.wav`);
    fs.writeFileSync(tempFilePath, testAudioBuffer);
    
    // Create a readable stream
    const fileStream = fs.createReadStream(tempFilePath);
    
    try {
      // Try to clone voice with custom name
      const voice = await client.voices.ivc.create({
        name: "Arun",
        description: "Test voice cloned via diagnostic script",
        files: [fileStream],
      });
      
      console.log('✅ Voice cloning successful');
      console.log('Voice ID:', voice.voiceId);
      console.log('Voice Name:', voice.name);
    } catch (cloneError) {
      console.log('❌ Voice cloning failed:', cloneError.message);
      
      // Try again without custom name
      console.log('\nTrying again without custom name...');
      try {
        const voice = await client.voices.ivc.create({
          name: `Cloned_${Date.now()}`,
          description: "Test voice cloned via diagnostic script",
          files: [fileStream],
        });
        
        console.log('✅ Voice cloning successful without custom name');
        console.log('Voice ID:', voice.voiceId);
      } catch (retryError) {
        console.log('❌ Voice cloning still failed:', retryError.message);
      }
    }
    
    // Clean up
    try {
      fs.unlinkSync(tempFilePath);
    } catch (cleanupError) {
      console.log('⚠️  Warning: Failed to clean up temporary file');
    }
    
    console.log('\n=== Diagnostic Complete ===');
    
  } catch (error) {
    console.log('❌ ERROR:', error.message);
  }
}

testVoiceCloning();