// Test script to verify voice ID fix
require('dotenv').config();
const { fetchValidVoices } = require('./utils/voiceUtils');

console.log('=== Testing Voice ID Fix ===\n');

async function testVoiceUtils() {
  try {
    console.log('Fetching voices with validation...');
    const voices = await fetchValidVoices(process.env.ELEVENLABS_API_KEY);
    
    console.log('✅ Successfully fetched voices');
    console.log('Total voices:', voices.length);
    
    if (voices.length > 0) {
      console.log('\nFirst 3 voices:');
      voices.slice(0, 3).forEach((voice, index) => {
        console.log(`  ${index + 1}. ${voice.name} (${voice.voice_id}) - ${voice.category}`);
        // Verify voice ID is not undefined
        if (!voice.voice_id) {
          console.log('  ❌ ERROR: Voice ID is undefined!');
        }
      });
    } else {
      console.log('⚠️  No voices found');
    }
  } catch (error) {
    console.log('❌ Error fetching voices:');
    console.log('Message:', error.message);
  }
}

testVoiceUtils();