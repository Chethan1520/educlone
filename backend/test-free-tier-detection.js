// Simple test for free tier key detection
const isFreeTierKey = (apiKey) => {
  // Free tier keys typically start with "sk_" followed by a shorter hash
  // This is a simple heuristic - in practice, you might want to call the ElevenLabs
  // API to check the account tier
  return apiKey && apiKey.startsWith("sk_") && apiKey.length < 50;
};

// Test the free tier detection function
console.log('Testing free tier key detection...');

// Test cases
const testCases = [
  { key: 'sk_2fba80e1344fa05394357e489400fde932df53c4ee8850a9', description: 'Your current key (appears to be free tier)' },
  { key: 'sk_abc123def456', description: 'Short free tier key' },
  { key: 'sk_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', description: 'Longer key (likely paid tier)' },
  { key: 'abcdefg', description: 'Non-sk prefixed key' },
  { key: null, description: 'Null key' },
  { key: '', description: 'Empty key' }
];

testCases.forEach(({ key, description }) => {
  const result = isFreeTierKey(key);
  console.log(`Key: ${key ? key.substring(0, 10) + '...' : 'null'} (${description})`);
  console.log(`  Is free tier: ${result}`);
  console.log('');
});

console.log('Test completed.');