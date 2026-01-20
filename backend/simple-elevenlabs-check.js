// Simple diagnostic script for ElevenLabs API features
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== ElevenLabs API Features Check ===\n');

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ ERROR: ELEVENLABS_API_KEY is not set');
  process.exit(1);
}

console.log('✅ API Key is set');

let client;
try {
  client = new ElevenLabsClient({ apiKey });
  console.log('✅ Client initialized successfully');
} catch (error) {
  console.log('❌ ERROR: Failed to initialize client');
  console.log('Error:', error.message);
  process.exit(1);
}

async function checkFeatures() {
  try {
    // Check User Info
    console.log('\n--- User Information ---');
    try {
      const userInfo = await client.user.get();
      console.log('Subscription tier:', userInfo.subscription?.tier || 'Unknown');
      console.log('Character limit:', userInfo.subscription?.character_limit || 'Unknown');
      console.log('Characters used:', userInfo.subscription?.character_count || 0);
    } catch (error) {
      console.log('Could not retrieve user info:', error.message);
    }

    // List Available Voices
    console.log('\n--- Available Voices ---');
    try {
      const voices = await client.voices.getAll();
      console.log('Total voices available:', voices.voices.length);
      
      // Show first 3 voices
      voices.voices.slice(0, 3).forEach((voice, index) => {
        console.log(`${index + 1}. ${voice.name} (${voice.voice_id}) - ${voice.category}`);
      });
      
      if (voices.voices.length > 3) {
        console.log(`... and ${voices.voices.length - 3} more voices`);
      }
    } catch (error) {
      console.log('Failed to fetch voices:', error.message);
    }

    // Test TTS with Different Models
    console.log('\n--- Text-to-Speech Models ---');
    const testVoiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel voice ID
    const testText = 'Hello, this is a test of ElevenLabs capabilities.';
    
    const modelsToTest = [
      { id: 'eleven_flash_v2_5', name: 'Flash v2.5' },
      { id: 'eleven_multilingual_v2', name: 'Multilingual v2' },
      { id: 'eleven_turbo_v2_5', name: 'Turbo v2.5' }
    ];
    
    for (const model of modelsToTest) {
      try {
        await client.textToSpeech.convert(testVoiceId, {
          text: testText,
          model_id: model.id
        });
        console.log(`✅ ${model.name} - Works correctly`);
      } catch (error) {
        console.log(`❌ ${model.name} - Failed:`, error.message);
      }
    }

    console.log('\n=== Feature Check Complete ===');
    
  } catch (error) {
    console.log('ERROR:', error.message);
  }
}

checkFeatures();