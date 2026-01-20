// Simple test for test mode functionality without loading the full service
const isFreeTierKey = (apiKey) => {
  return apiKey && apiKey.startsWith("sk_") && apiKey.length < 50;
};

// Test the test mode functionality
console.log('Testing test mode functionality...');

// Simulate the test mode logic
const ELEVENLABS_API_KEY = 'sk_2fba80e1344fa05394357e489400fde932df53c4ee8850a9';
const testMode = true; // Simulate manual test mode
const isFreeTier = isFreeTierKey(ELEVENLABS_API_KEY);

console.log('API Key:', ELEVENLABS_API_KEY.substring(0, 10) + '...');
console.log('Manual test mode:', testMode);
console.log('Auto-detected free tier:', isFreeTier);
console.log('Effective test mode:', testMode || isFreeTier);

if (testMode || isFreeTier) {
  console.log('✓ Test mode active: Would return fake voice ID "test_voice_123"');
} else {
  console.log('✗ Test mode inactive: Would call ElevenLabs API');
}