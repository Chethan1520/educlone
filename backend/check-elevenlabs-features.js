// Comprehensive diagnostic script for ElevenLabs API features
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== ElevenLabs API Features Diagnostic ===\n');

// Check API Key Status
console.log('1. API Key Status:');
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('   ❌ ERROR: ELEVENLABS_API_KEY is not set in environment variables');
  process.exit(1);
}

console.log('   ✅ API Key is set');
console.log('   Key length:', apiKey.length);
console.log('   Starts with "sk_":', apiKey.startsWith("sk_"));

// Initialize ElevenLabs Client
console.log('\n2. ElevenLabs Client Initialization:');
let client;
try {
  client = new ElevenLabsClient({ apiKey });
  console.log('   ✅ Client initialized successfully');
} catch (error) {
  console.log('   ❌ ERROR: Failed to initialize ElevenLabs client');
  console.log('   Error:', error.message);
  process.exit(1);
}

async function checkFeatures() {
  try {
    // 3. Check User Info
    console.log('\n3. User Information:');
    try {
      const userInfo = await client.user.get();
      console.log('   ✅ User info retrieved successfully');
      console.log('   Name:', userInfo.first_name, userInfo.last_name);
      console.log('   Email:', userInfo.email);
      console.log('   Subscription:', userInfo.subscription?.tier || 'Unknown');
      console.log('   Character limit:', userInfo.subscription?.character_limit || 'Unknown');
      console.log('   Characters used:', userInfo.subscription?.character_count || 0);
    } catch (error) {
      console.log('   ⚠️  Could not retrieve user info:', error.message);
    }

    // 4. List Available Voices
    console.log('\n4. Available Voices:');
    try {
      const voices = await client.voices.getAll();
      console.log('   ✅ Successfully fetched voices');
      console.log('   Total voices available:', voices.voices.length);
      
      // Show first 5 voices with details
      console.log('   Sample voices:');
      voices.voices.slice(0, 5).forEach((voice, index) => {
        console.log(`     ${index + 1}. ${voice.name} (${voice.voice_id})`);
        console.log(`        Category: ${voice.category || 'N/A'}`);
        console.log(`        Labels: ${voice.labels ? JSON.stringify(voice.labels) : 'None'}`);
      });
      
      if (voices.voices.length > 5) {
        console.log(`     ... and ${voices.voices.length - 5} more voices`);
      }
    } catch (error) {
      console.log('   ❌ ERROR: Failed to fetch voices');
      console.log('   Error:', error.message);
    }

    // 5. List Available Models
    console.log('\n5. Available Models:');
    try {
      const models = await client.models.getAll();
      console.log('   ✅ Successfully fetched models');
      console.log('   Total models available:', models.length);
      
      models.forEach((model, index) => {
        console.log(`     ${index + 1}. ${model.name} (${model.model_id})`);
        console.log(`        Description: ${model.description}`);
        console.log(`        Can be finetuned: ${model.can_be_finetuned}`);
        console.log(`        Can do text to speech: ${model.can_do_text_to_speech}`);
        console.log(`        Can do voice conversion: ${model.can_do_voice_conversion}`);
        console.log(`        Tokens per character: ${model.token_per_character || 'N/A'}`);
        console.log('');
      });
    } catch (error) {
      console.log('   ⚠️  Could not fetch models:', error.message);
    }

    // 6. Test TTS with Different Models
    console.log('\n6. Text-to-Speech Capabilities:');
    const testVoiceId = '21m00Tcm4TlvDq8ikWAM'; // Rachel voice ID
    const testText = 'This is a test of ElevenLabs text to speech capabilities.';
    
    const modelsToTest = [
      { id: 'eleven_flash_v2_5', name: 'Flash v2.5 (Low Latency)' },
      { id: 'eleven_multilingual_v2', name: 'Multilingual v2' },
      { id: 'eleven_turbo_v2_5', name: 'Turbo v2.5' },
      { id: 'eleven_monolingual_v1', name: 'Monolingual v1' }
    ];
    
    for (const model of modelsToTest) {
      try {
        console.log(`   Testing ${model.name}...`);
        const audio = await client.textToSpeech.convert(testVoiceId, {
          text: testText,
          model_id: model.id,
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.5
          }
        });
        console.log(`   ✅ ${model.name} works correctly`);
      } catch (error) {
        console.log(`   ⚠️  ${model.name} failed:`, error.message);
      }
    }

    // 7. Check Voice Settings Capabilities
    console.log('\n7. Voice Settings Information:');
    try {
      // Get voice settings for a sample voice
      const voiceSettings = await client.textToSpeech.getDefaultVoiceSettings();
      console.log('   ✅ Default voice settings retrieved');
      console.log('   Stability:', voiceSettings.stability);
      console.log('   Similarity boost:', voiceSettings.similarity_boost);
    } catch (error) {
      console.log('   ⚠️  Could not retrieve voice settings:', error.message);
    }

    // 8. Check Speech History (if available)
    console.log('\n8. Speech History:');
    try {
      // This might not be available in all API versions
      console.log('   ⚠️  Speech history check not implemented in this client version');
    } catch (error) {
      console.log('   ⚠️  Speech history not available:', error.message);
    }

    console.log('\n=== Diagnostic Complete ===');
    
  } catch (error) {
    console.log('   ❌ ERROR: Feature check failed');
    console.log('   Error:', error.message);
  }
}

checkFeatures();