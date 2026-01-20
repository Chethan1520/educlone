// Focused diagnostic script for ElevenLabs API issues
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== Focused ElevenLabs API Diagnostics ===\n');

// Check environment
console.log('API Key:', process.env.ELEVENLABS_API_KEY ? 
  `${process.env.ELEVENLABS_API_KEY.substring(0, 10)}...${process.env.ELEVENLABS_API_KEY.slice(-5)}` : 
  'NOT SET');

// Initialize client
const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY
});

console.log('\n1. Testing voices list...');
client.voices.getAll()
  .then(voices => {
    console.log('✅ Voices fetched successfully');
    console.log('Total voices:', voices.voices.length);
    
    // Show first few voices
    console.log('\nFirst 3 voices:');
    voices.voices.slice(0, 3).forEach((voice, index) => {
      console.log(`  ${index + 1}. ${voice.name} (${voice.voice_id}) - ${voice.category}`);
    });
    
    // Test with a valid premade voice
    const premadeVoice = voices.voices.find(v => v.category === 'premade');
    if (premadeVoice) {
      console.log(`\n2. Testing TTS with ${premadeVoice.name}...`);
      
      client.textToSpeech.convert(premadeVoice.voice_id, {
        text: "This is a diagnostic test.",
        model_id: "eleven_flash_v2_5"
      })
      .then(audio => {
        console.log('✅ TTS generation successful');
        console.log('Audio stream readable:', audio.readable);
      })
      .catch(ttsError => {
        console.log('❌ TTS generation failed:');
        console.log('Message:', ttsError.message);
        if (ttsError.status) console.log('Status:', ttsError.status);
        if (ttsError.response) {
          ttsError.response.text().then(text => {
            console.log('Response body:', text);
          }).catch(() => {
            console.log('Could not read response body');
          });
        }
      });
    } else {
      console.log('\n⚠️  No premade voices found for testing');
    }
  })
  .catch(error => {
    console.log('❌ Voices fetch failed:');
    console.log('Message:', error.message);
    if (error.status) console.log('Status:', error.status);
    if (error.response) {
      error.response.text().then(text => {
        console.log('Response body:', text);
      }).catch(() => {
        console.log('Could not read response body');
      });
    }
  });