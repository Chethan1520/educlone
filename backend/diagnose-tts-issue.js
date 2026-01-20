// Diagnostic script for TTS generation issues
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== TTS Generation Issue Diagnostic ===\n');

// Check 1: API Key Status
console.log('1. API Key Status:');
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('   ❌ ERROR: ELEVENLABS_API_KEY is not set in environment variables');
  process.exit(1);
}

console.log('   ✅ API Key is set');
console.log('   Key length:', apiKey.length);
console.log('   Starts with "sk_":', apiKey.startsWith("sk_"));

// Check 2: API Key Tier
const isFreeTier = apiKey.startsWith("sk_") && apiKey.length < 50;
console.log('   Free tier detected:', isFreeTier);
if (isFreeTier) {
  console.log('   ⚠️  WARNING: Free tier keys may have limitations');
}

// Check 3: ElevenLabs Client Initialization
console.log('\n2. ElevenLabs Client:');
try {
  const client = new ElevenLabsClient({ apiKey });
  console.log('   ✅ Client initialized successfully');
} catch (error) {
  console.log('   ❌ ERROR: Failed to initialize ElevenLabs client');
  console.log('   Error:', error.message);
  process.exit(1);
}

// Check 4: Test API Connectivity
console.log('\n3. API Connectivity Test:');
const testVoiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel voice ID
const testText = 'This is a test message to verify ElevenLabs API connectivity.';

async function testAPI() {
  try {
    const client = new ElevenLabsClient({ apiKey });
    
    console.log('   Testing TTS generation...');
    const audio = await client.textToSpeech.convert(testVoiceId, {
      text: testText,
      model_id: 'eleven_flash_v2_5',
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.5
      }
    });
    
    console.log('   ✅ TTS generation successful');
    console.log('   Audio stream type:', typeof audio);
    console.log('   Audio stream readable:', audio.readable);
    
    // Test voice listing
    console.log('\n4. Voice Listing Test:');
    console.log('   Fetching available voices...');
    const voices = await client.voices.getAll();
    console.log('   ✅ Successfully fetched', voices.voices.length, 'voices');
    
  } catch (error) {
    console.log('   ❌ ERROR: API test failed');
    console.log('   Error:', error.message);
    
    // Provide specific troubleshooting guidance
    if (error.message.includes('401')) {
      console.log('   🔧 TROUBLESHOOTING: Unauthorized - Check if your API key is valid');
    } else if (error.message.includes('400')) {
      console.log('   🔧 TROUBLESHOOTING: Bad request - Check parameters');
    } else if (error.message.includes('429')) {
      console.log('   🔧 TROUBLESHOOTING: Rate limit exceeded - Try again later');
    } else if (error.message.includes('500')) {
      console.log('   🔧 TROUBLESHOOTING: Server error - ElevenLabs service issue');
    }
  }
}

testAPI();