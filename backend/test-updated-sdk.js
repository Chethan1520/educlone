// Test script for updated ElevenLabs SDK
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== Testing Updated ElevenLabs SDK ===\n');

const client = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY
});

console.log('Fetching voices with updated SDK...');

client.voices.getAll()
  .then(voices => {
    console.log('✅ Voices fetched successfully');
    console.log('Total voices:', voices.voices.length);
    
    // Show first few voices with their IDs
    console.log('\nFirst 3 voices:');
    voices.voices.slice(0, 3).forEach((voice, index) => {
      console.log(`  ${index + 1}. ${voice.name} (${voice.voice_id}) - ${voice.category}`);
    });
    
    // Test with a premade voice
    const premadeVoice = voices.voices.find(v => v.category === 'premade');
    if (premadeVoice) {
      console.log(`\nTesting TTS with ${premadeVoice.name} (${premadeVoice.voice_id})...`);
      
      client.textToSpeech.convert(premadeVoice.voice_id, {
        text: "This is a test with the updated ElevenLabs SDK.",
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
      });
    }
  })
  .catch(error => {
    console.log('❌ Voices fetch failed:');
    console.log('Message:', error.message);
    if (error.status) console.log('Status:', error.status);
  });