// Comprehensive diagnostic script for ElevenLabs API and logging issues
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== Comprehensive ElevenLabs API Diagnostics ===\n');

// Enable detailed logging
process.env.DEBUG = 'elevenlabs:*';

// Check environment variables
console.log('1. Environment Variables Check:');
console.log('   ELEVENLABS_API_KEY:', process.env.ELEVENLABS_API_KEY ? 
  `${process.env.ELEVENLABS_API_KEY.substring(0, 10)}...${process.env.ELEVENLABS_API_KEY.slice(-5)}` : 
  'NOT SET');
console.log('   NODE_ENV:', process.env.NODE_ENV || 'NOT SET');

// Check API key permissions by testing different endpoints
console.log('\n2. API Key Permissions Test:');

async function testPermissions() {
  const client = new ElevenLabsClient({
    apiKey: process.env.ELEVENLABS_API_KEY
  });
  
  try {
    // Test 1: List voices (basic permission)
    console.log('   Testing voices.getAll()...');
    const voices = await client.voices.getAll();
    console.log('   ✅ Voices API accessible');
    console.log('   Total voices:', voices.voices.length);
    
    // Test 2: Get user info (account permission)
    console.log('   Testing user.getInfo()...');
    const user = await client.user.getInfo();
    console.log('   ✅ User info accessible');
    console.log('   Subscription tier:', user.subscription.tier);
    console.log('   Character limit:', user.subscription.character_limit);
    console.log('   Characters used:', user.subscription.character_count);
    
    // Test 3: Try to get a specific voice (TTS permission)
    if (voices.voices.length > 0) {
      const testVoice = voices.voices[0];
      console.log(`   Testing voice access for: ${testVoice.name} (${testVoice.voice_id})`);
      
      try {
        // This should work for premade voices
        const voiceDetails = await client.voices.get(testVoice.voice_id);
        console.log('   ✅ Voice details accessible');
      } catch (voiceError) {
        console.log('   ⚠️  Voice details access failed:', voiceError.message);
      }
    }
    
  } catch (error) {
    console.log('   ❌ Permission test failed:');
    console.log('   Message:', error.message);
    console.log('   Status:', error.status || 'N/A');
    
    if (error.response) {
      try {
        const errorBody = await error.response.text();
        console.log('   Response body:', errorBody);
      } catch (bodyError) {
        console.log('   Could not read response body:', bodyError.message);
      }
    }
  }
}

// Test TTS generation with proper error handling
console.log('\n3. TTS Generation Test:');

async function testTTS() {
  const client = new ElevenLabsClient({
    apiKey: process.env.ELEVENLABS_API_KEY
  });
  
  try {
    // First get a valid voice ID
    console.log('   Fetching voices...');
    const voices = await client.voices.getAll();
    
    if (voices.voices.length === 0) {
      console.log('   ⚠️  No voices available for testing');
      return;
    }
    
    // Find a premade voice for testing
    const premadeVoice = voices.voices.find(v => v.category === 'premade');
    const testVoice = premadeVoice || voices.voices[0];
    
    console.log(`   Testing TTS with voice: ${testVoice.name} (${testVoice.voice_id})`);
    
    // Test TTS generation
    const audioStream = await client.textToSpeech.convert(testVoice.voice_id, {
      text: "This is a comprehensive diagnostic test of the ElevenLabs API integration.",
      model_id: "eleven_flash_v2_5",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75
      }
    });
    
    console.log('   ✅ TTS generation successful');
    console.log('   Stream type:', typeof audioStream);
    console.log('   Stream readable:', audioStream.readable);
    
    // Try to consume a small amount of the stream to verify it works
    let chunks = 0;
    for await (const chunk of audioStream) {
      chunks++;
      if (chunks === 1) {
        console.log('   ✅ Audio stream is readable');
        console.log('   First chunk size:', chunk.length, 'bytes');
        break;
      }
    }
    
  } catch (error) {
    console.log('   ❌ TTS generation failed:');
    console.log('   Name:', error.name);
    console.log('   Message:', error.message);
    console.log('   Status:', error.status || 'N/A');
    
    // Detailed error information
    if (error.response) {
      console.log('   Response status:', error.response.status);
      try {
        const contentType = error.response.headers.get('content-type');
        console.log('   Content-Type:', contentType);
        
        if (contentType && contentType.includes('application/json')) {
          const errorBody = await error.response.json();
          console.log('   Response JSON:', JSON.stringify(errorBody, null, 2));
        } else {
          const errorBody = await error.response.text();
          console.log('   Response body:', errorBody);
        }
      } catch (bodyError) {
        console.log('   Could not parse response body:', bodyError.message);
      }
    }
    
    // Specific troubleshooting for common issues
    if (error.message && error.message.includes('401')) {
      console.log('   🔧 TROUBLESHOOTING: Unauthorized - Check API key validity and permissions');
      console.log('      - Ensure your API key has "text_to_speech" permission');
      console.log('      - Verify the key is correctly copied to your .env file');
    } else if (error.message && error.message.includes('400')) {
      console.log('   🔧 TROUBLESHOOTING: Bad request - Check request parameters');
      console.log('      - Verify voice_id is valid');
      console.log('      - Check text length (must be non-empty)');
    } else if (error.message && error.message.includes('404')) {
      console.log('   🔧 TROUBLESHOOTING: Not found - Check voice_id validity');
      console.log('      - Ensure the voice exists in your account');
      console.log('      - For cloned voices, verify the voice_id is correct');
    } else if (error.message && error.message.includes('429')) {
      console.log('   🔧 TROUBLESHOOTING: Rate limit exceeded - Try again later');
    }
  }
}

// Test voice cloning permissions
console.log('\n4. Voice Cloning Permissions Test:');

async function testVoiceCloning() {
  const client = new ElevenLabsClient({
    apiKey: process.env.ELEVENLABS_API_KEY
  });
  
  try {
    console.log('   Testing voice cloning endpoint access...');
    // This will fail because we don\'t have a valid audio file, but it will test permissions
    await client.voices.ivc.create({
      name: "Test Voice",
      description: "Diagnostic test voice"
    });
  } catch (error) {
    // We expect this to fail, but we can check if it's a permission error
    if (error.message && error.message.includes('permission')) {
      console.log('   ❌ Voice cloning permission denied');
      console.log('   Message:', error.message);
    } else if (error.message && error.message.includes('files')) {
      console.log('   ✅ Voice cloning endpoint accessible (failed due to missing files, which is expected)');
    } else {
      console.log('   ⚠️  Voice cloning test result unclear:', error.message);
    }
  }
}

// Run all tests
async function runAllTests() {
  await testPermissions();
  await testTTS();
  await testVoiceCloning();
  
  console.log('\n=== Diagnostics Complete ===');
  console.log('\nIf you\'re not seeing detailed error messages in your backend terminal:');
  console.log('1. Ensure NODE_ENV is NOT set to "production" in your .env file');
  console.log('2. Check that your backend server is running with console output enabled');
  console.log('3. Look for errors in both the backend terminal and browser developer tools');
  console.log('4. Make sure you\'re checking the correct terminal where the server is running');
}

runAllTests().catch(error => {
  console.log('\n=== Diagnostics Failed ===');
  console.log('Unexpected error:', error);
});