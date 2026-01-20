// Enhanced diagnostic script for ElevenLabs API issues
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== Enhanced ElevenLabs API Diagnostics ===\n');

// Check environment variables
console.log('1. Environment Variables Check:');
console.log('   ELEVENLABS_API_KEY:', process.env.ELEVENLABS_API_KEY ? 
  `${process.env.ELEVENLABS_API_KEY.substring(0, 10)}...${process.env.ELEVENLABS_API_KEY.slice(-5)}` : 
  'NOT SET');
console.log('   NODE_ENV:', process.env.NODE_ENV || 'NOT SET');

// Check API key format
console.log('\n2. API Key Analysis:');
if (process.env.ELEVENLABS_API_KEY) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  console.log('   Length:', apiKey.length);
  console.log('   Starts with "sk_":', apiKey.startsWith('sk_'));
  console.log('   Free tier (sk_ + <50 chars):', apiKey.startsWith('sk_') && apiKey.length < 50);
  
  // Try to determine key type based on format
  if (apiKey.startsWith('sk_')) {
    if (apiKey.length < 50) {
      console.log('   ⚠️  Likely free tier key');
    } else {
      console.log('   ✅ Likely paid tier key');
    }
  } else {
    console.log('   ✅ Likely paid tier key (different format)');
  }
} else {
  console.log('   ❌ API key not set!');
  process.exit(1);
}

// Test ElevenLabs client initialization
console.log('\n3. ElevenLabs Client Test:');
let client;
try {
  client = new ElevenLabsClient({
    apiKey: process.env.ELEVENLABS_API_KEY
  });
  console.log('   ✅ Client initialized successfully');
} catch (error) {
  console.log('   ❌ Client initialization failed:', error.message);
  process.exit(1);
}

// Test API connectivity with detailed error handling
console.log('\n4. API Connectivity Test:');

async function testAPI() {
  try {
    console.log('   Testing voices.getAll()...');
    const voices = await client.voices.getAll();
    console.log('   ✅ Successfully fetched voices list');
    console.log('   Voice count:', voices.voices.length);
    
    // Try to find a standard voice for testing
    const standardVoice = voices.voices.find(v => v.category === 'premade');
    if (standardVoice) {
      console.log('   Found standard voice for testing:', standardVoice.name);
      
      // Test TTS with standard voice
      console.log('\n5. Standard Voice TTS Test:');
      try {
        console.log('   Generating speech with', standardVoice.name, '...');
        const audioStream = await client.textToSpeech.convert(standardVoice.voice_id, {
          text: "This is a diagnostic test of the ElevenLabs API.",
          model_id: "eleven_flash_v2_5",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75
          }
        });
        
        console.log('   ✅ TTS generation successful');
        console.log('   Stream type:', typeof audioStream);
        console.log('   Stream readable:', audioStream.readable);
        
      } catch (ttsError) {
        console.log('   ❌ TTS generation failed:');
        console.log('   Status code:', ttsError.status || 'N/A');
        console.log('   Message:', ttsError.message);
        
        // Try to parse detailed error response
        if (ttsError.response) {
          console.log('   Response status:', ttsError.response.status);
          console.log('   Response headers:', JSON.stringify(ttsError.response.headers, null, 2));
          
          // Try to get response body
          try {
            const responseBody = await ttsError.response.text();
            console.log('   Response body:', responseBody);
          } catch (bodyError) {
            console.log('   Could not read response body:', bodyError.message);
          }
        }
      }
    } else {
      console.log('   ⚠️  No standard voices found for testing');
    }
    
  } catch (error) {
    console.log('   ❌ Voices API call failed:');
    console.log('   Name:', error.name);
    console.log('   Message:', error.message);
    console.log('   Status:', error.status || 'N/A');
    
    // Detailed error information
    if (error.response) {
      console.log('   Response status:', error.response.status);
      try {
        const errorBody = await error.response.text();
        console.log('   Response body:', errorBody);
      } catch (bodyError) {
        console.log('   Could not read error response body:', bodyError.message);
      }
    }
    
    // Check for common issues
    if (error.message && error.message.includes('401')) {
      console.log('   🔧 TROUBLESHOOTING: Unauthorized - Check API key validity and permissions');
    } else if (error.message && error.message.includes('400')) {
      console.log('   🔧 TROUBLESHOOTING: Bad request - Check request parameters');
    } else if (error.message && error.message.includes('429')) {
      console.log('   🔧 TROUBLESHOOTING: Rate limit exceeded - Try again later');
    }
  }
}

// Run the test
testAPI().then(() => {
  console.log('\n=== Diagnostics Complete ===');
}).catch(error => {
  console.log('\n=== Diagnostics Failed ===');
  console.log('Unexpected error:', error);
});