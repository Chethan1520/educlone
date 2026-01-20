require('dotenv').config();
const { isFreeTierKey } = require('./services/voiceCloningService');

console.log('Checking ElevenLabs API key...');
console.log('API Key:', process.env.ELEVENLABS_API_KEY);
console.log('Is Free Tier:', isFreeTierKey(process.env.ELEVENLABS_API_KEY));

if (isFreeTierKey(process.env.ELEVENLABS_API_KEY)) {
  console.log('\nYour API key is detected as a free-tier key.');
  console.log('This means the system will automatically use test mode to avoid consuming credits.');
  console.log('\nTo use actual voice cloning:');
  console.log('1. Upgrade your ElevenLabs account to a paid plan');
  console.log('2. Get a new API key from your ElevenLabs dashboard');
  console.log('3. Update your .env file with the new API key');
} else {
  console.log('\nYour API key is detected as a paid-tier key.');
  console.log('You should be able to use actual voice cloning without test mode.');
}