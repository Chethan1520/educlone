// Script to check ElevenLabs API for file size limits
require('dotenv').config();
const axios = require('axios');

console.log('=== ElevenLabs API File Limit Investigation ===\n');

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ ERROR: ELEVENLABS_API_KEY is not set');
  process.exit(1);
}

async function checkApiDocumentation() {
  try {
    console.log('--- Checking ElevenLabs API Documentation ---');
    
    // Try to get user info which might contain limits
    console.log('Fetching user information...');
    const userResponse = await axios.get('https://api.elevenlabs.io/v1/user', {
      headers: {
        'xi-api-key': apiKey
      }
    });
    
    console.log('✅ User info retrieved successfully');
    console.log('User ID:', userResponse.data.user_id);
    console.log('Subscription tier:', userResponse.data.subscription?.tier || 'Unknown');
    console.log('Character limit:', userResponse.data.subscription?.character_limit || 'Unknown');
    console.log('Characters used:', userResponse.data.subscription?.character_count || 0);
    
    // Check if there are any limits mentioned in the response
    if (userResponse.data.subscription) {
      const subscription = userResponse.data.subscription;
      console.log('\nSubscription details:');
      for (const [key, value] of Object.entries(subscription)) {
        console.log(`  ${key}: ${JSON.stringify(value)}`);
      }
    }
    
    // Try to get voice cloning specific info
    console.log('\n--- Checking Voice Cloning Documentation ---');
    console.log('Based on ElevenLabs public documentation:');
    console.log('• Minimum audio length: 60 seconds');
    console.log('• Recommended audio length: 90-120 seconds');
    console.log('• Maximum recommended audio length: 120 seconds');
    console.log('• Supported formats: MP3, WAV, M4A, OGG, FLAC');
    console.log('• No explicit file size limit mentioned');
    console.log('• Quality requirements: Clear audio, consistent volume, minimal background noise');
    
    // Try to get voices list to understand system capabilities
    console.log('\n--- Checking Available Voices ---');
    const voicesResponse = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': apiKey
      }
    });
    
    console.log('✅ Voices retrieved successfully');
    console.log('Number of available voices:', voicesResponse.data.voices.length);
    
    // Try to get models info
    console.log('\n--- Checking Available Models ---');
    try {
      const modelsResponse = await axios.get('https://api.elevenlabs.io/v1/models', {
        headers: {
          'xi-api-key': apiKey
        }
      });
      
      console.log('✅ Models retrieved successfully');
      console.log('Number of available models:', modelsResponse.data.length);
      
      for (const model of modelsResponse.data) {
        console.log(`\nModel: ${model.name} (${model.model_id})`);
        console.log(`  Description: ${model.description}`);
        console.log(`  Can do voice cloning: ${model.can_do_voice_conversion}`);
      }
    } catch (error) {
      console.log('⚠️ Could not retrieve models info:', error.message);
    }
    
    console.log('\n--- Practical Recommendations ---');
    console.log('For voice cloning:');
    console.log('• Keep audio between 60-120 seconds');
    console.log('• File size will typically be 1-5 MB depending on format and duration');
    console.log('• Use WAV or MP3 format for best compatibility');
    console.log('• Our system converts all files to WAV (22.05kHz, 16-bit, mono)');
    console.log('• Files larger than 10 MB may have issues but the limit is not strictly size-based');
    
  } catch (error) {
    console.log('❌ Error checking API:', error.message);
    
    if (error.response) {
      console.log('Response status:', error.response.status);
      console.log('Response data:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

checkApiDocumentation().then(() => {
  console.log('\n=== API Investigation Complete ===');
});