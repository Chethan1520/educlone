// Check if ElevenLabs API key is free tier or paid tier
require('dotenv').config();

const isFreeTierKey = (apiKey) => {
  // Free tier keys typically start with "sk_" followed by a shorter hash
  return apiKey && apiKey.startsWith("sk_") && apiKey.length < 50;
};

console.log('=== ElevenLabs API Key Status Check ===');
console.log('API Key:', process.env.ELEVENLABS_API_KEY ? 
  process.env.ELEVENLABS_API_KEY.substring(0, 15) + '...' + 
  process.env.ELEVENLABS_API_KEY.substring(process.env.ELEVENLABS_API_KEY.length - 5) : 
  'NOT SET');

console.log('Key Length:', process.env.ELEVENLABS_API_KEY ? process.env.ELEVENLABS_API_KEY.length : 'N/A');
console.log('Starts with "sk_":', process.env.ELEVENLABS_API_KEY ? process.env.ELEVENLABS_API_KEY.startsWith("sk_") : 'N/A');
console.log('Is Free Tier:', isFreeTierKey(process.env.ELEVENLABS_API_KEY));

if (isFreeTierKey(process.env.ELEVENLABS_API_KEY)) {
  console.log('\n⚠️  WARNING: Your API key is detected as a free-tier key.');
  console.log('This may result in test mode being used to avoid consuming credits.');
} else {
  console.log('\n✅ GOOD: Your API key appears to be a paid-tier key.');
  console.log('Voice cloning should work without test mode and will consume actual credits.');
}

console.log('\nNote: This is a simple heuristic check. For definitive verification,');
console.log('please check your ElevenLabs dashboard directly.');