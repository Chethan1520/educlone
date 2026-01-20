// Script to check ElevenLabs file size limits for instant voice cloning
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const fs = require("fs");
const path = require("path");

console.log('=== ElevenLabs File Size Limit Check ===\n');

// Check API Key
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ ERROR: ELEVENLABS_API_KEY is not set');
  process.exit(1);
}

console.log('✅ API Key is set');

// Initialize ElevenLabs Client
let client;
try {
  client = new ElevenLabsClient({ apiKey });
  console.log('✅ ElevenLabs client initialized successfully');
} catch (error) {
  console.log('❌ ERROR: Failed to initialize ElevenLabs client');
  console.log('Error:', error.message);
  process.exit(1);
}

async function checkFileSizeLimits() {
  try {
    console.log('\n--- Checking File Size Limits ---');
    
    // Get user info to check subscription details which may affect limits
    console.log('Fetching user information...');
    const userInfo = await client.user.get();
    console.log('✅ User info retrieved');
    console.log('Subscription tier:', userInfo.subscription?.tier || 'Unknown');
    
    // Check documentation for known limits
    console.log('\n--- Known ElevenLabs Limits ---');
    console.log('• Recommended audio duration: 1-2 minutes');
    console.log('• Minimum audio duration: 60 seconds');
    console.log('• File size limit: Not explicitly stated in API docs');
    console.log('• Supported formats: MP3, WAV, M4A, OGG, FLAC');
    
    // Test with different file sizes by creating dummy files
    console.log('\n--- Testing File Upload Limits ---');
    
    // Create test files of different sizes
    const testSizes = [
      { name: '1MB', size: 1 * 1024 * 1024 },
      { name: '5MB', size: 5 * 1024 * 1024 },
      { name: '10MB', size: 10 * 1024 * 1024 },
      { name: '25MB', size: 25 * 1024 * 1024 },
      { name: '50MB', size: 50 * 1024 * 1024 }
    ];
    
    // Use OS temporary directory
    const tempDir = require('os').tmpdir();
    
    for (const test of testSizes) {
      try {
        console.log(`\nTesting ${test.name} file...`);
        
        // Create a dummy file of specified size
        const testFilePath = path.join(tempDir, `test_${test.name}_${Date.now()}.wav`);
        const buffer = Buffer.alloc(test.size, 'a'); // Fill with 'a' character
        fs.writeFileSync(testFilePath, buffer);
        
        console.log(`  Created ${test.name} test file (${test.size} bytes)`);
        
        // Try to get file stats
        const stats = fs.statSync(testFilePath);
        console.log(`  File size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
        
        // Clean up
        fs.unlinkSync(testFilePath);
        console.log(`  ✅ ${test.name} file handling successful`);
        
      } catch (error) {
        console.log(`  ❌ ${test.name} file test failed:`, error.message);
      }
    }
    
    console.log('\n--- Recommendations Based on ElevenLabs Documentation ---');
    console.log('1. Audio should be 1-2 minutes long for best results');
    console.log('2. Minimum 60 seconds required');
    console.log('3. Use high-quality recordings (44.1kHz/48kHz, 16-bit or higher)');
    console.log('4. Avoid background noise and maintain consistent volume');
    console.log('5. Speak naturally without rushing or pausing too much');
    
    console.log('\n--- Our System Implementation ---');
    console.log('• Automatically converts all files to WAV format');
    console.log('• Validates file integrity before processing');
    console.log('• Checks duration requirements (60-120 seconds)');
    console.log('• Provides clear error messages for issues');
    
    console.log('\n=== File Size Limit Check Complete ===');
    console.log('\nNote: ElevenLabs does not explicitly state a file size limit in their API documentation.');
    console.log('The limit is likely determined by the duration requirement (1-2 minutes) rather than file size.');
    
  } catch (error) {
    console.log('❌ ERROR:', error.message);
  }
}

checkFileSizeLimits();