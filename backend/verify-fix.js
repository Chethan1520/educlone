// Verification script for TTS generation fix
require('dotenv').config();

console.log('=== TTS Generation Fix Verification ===\n');

// Check API Key
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ ERROR: ELEVENLABS_API_KEY is not set');
  process.exit(1);
}

console.log('✅ API Key is set');
console.log('Key length:', apiKey.length);

// Simple validation
if (apiKey.length < 32) {
  console.log('⚠️  WARNING: API key seems unusually short');
}

console.log('\n✅ Setup looks correct!');
console.log('\nNext steps:');
console.log('1. Ensure your ElevenLabs API key has "text_to_speech" permission enabled');
console.log('2. Restart your backend server to load the new environment variables');
console.log('3. Try generating speech again through the Voice Cloning TTS panel');