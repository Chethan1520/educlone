// Test script for multi-key logic
require('dotenv').config();
const { getElevenLabsClient, getApiKeyByIndex } = require('./services/voiceCloningService');

console.log('=== Multi-Key Logic Test ===\n');

// 1. Check Environment Variables
console.log('1. Checking Environment Variables:');
const key1 = process.env.ELEVENLABS_API_KEY;
const key2 = process.env.ELEVENLABS_API_KEY_2;

console.log(`   ELEVENLABS_API_KEY: ${key1 ? 'Set (starts with ' + key1.substring(0, 5) + '...)' : 'Not Set'}`);
console.log(`   ELEVENLABS_API_KEY_2: ${key2 ? 'Set (starts with ' + key2.substring(0, 5) + '...)' : 'Not Set'}`);

// 2. Test getApiKeyByIndex
console.log('\n2. Testing getApiKeyByIndex:');
const retrievedKey1 = getApiKeyByIndex(0);
const retrievedKey2 = getApiKeyByIndex(1);
const retrievedKey3 = getApiKeyByIndex(2); // Should default to primary

console.log(`   Index 0: ${retrievedKey1 === key1 ? 'Matches Key 1' : 'Mismatch'}`);
console.log(`   Index 1: ${retrievedKey2 === key2 ? 'Matches Key 2' : (key2 ? 'Mismatch' : 'Matches Default (Key 1) if Key 2 not set')}`);
console.log(`   Index 2: ${retrievedKey3 === key1 ? 'Defaults to Key 1' : 'Mismatch'}`);

// 3. Test Client Initialization
console.log('\n3. Testing Client Initialization:');
try {
    const client1 = getElevenLabsClient(0);
    console.log('   Client 0 initialized successfully');

    if (key2) {
        const client2 = getElevenLabsClient(1);
        console.log('   Client 1 initialized successfully');
    } else {
        console.log('   Skipping Client 1 initialization (Key 2 not set)');
    }
} catch (error) {
    console.error('   Client initialization failed:', error.message);
}

console.log('\n=== Test Complete ===');
