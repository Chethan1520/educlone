// Script to test voice cloning with a limit
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const fs = require("fs");
const path = require("path");

console.log('=== Voice Cloning Limit Test ===\n');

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
  console.log('✅ ElevenLabs client initialized successfully');
} catch (error) {
  console.log('❌ ERROR: Failed to initialize ElevenLabs client');
  console.log('Error:', error.message);
  process.exit(1);
}

async function testVoiceCloningWithLimit(limit = 3) {
  try {
    console.log(`\n--- Testing Voice Cloning (Limit: ${limit} voices) ---`);
    
    // Check current voices first
    console.log('Checking current cloned voices...');
    const voices = await client.voices.getAll();
    const clonedVoices = voices.voices.filter(voice => voice.category === 'cloned');
    console.log(`Currently you have ${clonedVoices.length} cloned voices.`);
    
    const remainingSlots = 10 - clonedVoices.length;
    console.log(`You can clone ${remainingSlots} more voices with your account.`);
    
    if (remainingSlots <= 0) {
      console.log('❌ You have reached your voice cloning limit (10 voices).');
      return;
    }
    
    const voicesToClone = Math.min(limit, remainingSlots);
    console.log(`Attempting to clone ${voicesToClone} voices...`);
    
    const clonedVoiceIds = [];
    
    for (let i = 0; i < voicesToClone; i++) {
      try {
        console.log(`\n--- Cloning Voice ${i + 1} ---`);
        
        // Create a simple test audio buffer (this is just for testing)
        // In a real scenario, you would use an actual voice sample
        const testAudioBuffer = Buffer.from('RIFF$\0\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0D\xac\0\0\x88X\x01\0\x02\0\x10\0data\0\0\0\0', 'binary');
        
        // Write to temporary file
        const tempDir = require('os').tmpdir();
        const tempFilePath = path.join(tempDir, `test_audio_${Date.now()}_${i}.wav`);
        fs.writeFileSync(tempFilePath, testAudioBuffer);
        
        // Create a readable stream
        const fileStream = fs.createReadStream(tempFilePath);
        
        // Clone voice with unique name
        const voiceName = `TestVoice_${Date.now()}_${i}`;
        console.log(`Cloning voice with name: ${voiceName}`);
        
        const voice = await client.voices.ivc.create({
          name: voiceName,
          description: `Test voice #${i + 1} cloned via limit test`,
          files: [fileStream],
        });
        
        console.log(`✅ Voice ${i + 1} cloned successfully`);
        console.log(`   Voice ID: ${voice.voiceId}`);
        console.log(`   Voice Name: ${voice.name || voiceName}`);
        
        clonedVoiceIds.push(voice.voiceId);
        
        // Clean up temporary file
        try {
          fs.unlinkSync(tempFilePath);
        } catch (cleanupError) {
          console.log('⚠️  Warning: Failed to clean up temporary file');
        }
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.log(`❌ Failed to clone voice ${i + 1}:`, error.message);
        // Continue with next voice
      }
    }
    
    console.log(`\n--- Test Summary ---`);
    console.log(`Successfully cloned ${clonedVoiceIds.length} voices:`);
    clonedVoiceIds.forEach((id, index) => {
      console.log(`  ${index + 1}. ${id}`);
    });
    
    console.log('\n=== Voice Cloning Limit Test Complete ===');
    
  } catch (error) {
    console.log('❌ ERROR:', error.message);
  }
}

// Run the test with a limit of 3 voices (you can change this number)
testVoiceCloningWithLimit(3);