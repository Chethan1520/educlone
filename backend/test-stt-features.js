#!/usr/bin/env node

/**
 * STT Features Test Script
 * Tests all three STT features:
 * 1. Sarvam audio to audio text (transcription)
 * 2. Sarvam audio to English text (translation)
 * 3. ElevenLabs audio/video to text
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { sarvamSTT, elevenlabsSTT, sarvamSTTTranslate } = require('./services/sttService');

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

function colorLog(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function checkEnvironmentVariables() {
  colorLog('\\n=== Environment Variables Check ===', 'cyan');
  
  const sarvamKey = process.env.SARVAM_API_KEY;
  const elevenlabsKey = process.env.ELEVENLABS_API_KEY;
  
  colorLog('SARVAM_API_KEY: ' + (sarvamKey ? '✓ Set' : '✗ Not set'), sarvamKey ? 'green' : 'red');
  colorLog('ELEVENLABS_API_KEY: ' + (elevenlabsKey ? '✓ Set' : '✗ Not set'), elevenlabsKey ? 'green' : 'red');
  
  if (!sarvamKey) {
    colorLog('  → Add SARVAM_API_KEY to your .env file', 'yellow');
  }
  if (!elevenlabsKey) {
    colorLog('  → Add ELEVENLABS_API_KEY to your .env file', 'yellow');
  }
  
  return { sarvamKey: !!sarvamKey, elevenlabsKey: !!elevenlabsKey };
}

function createTestAudioBuffer() {
  // Create a minimal WAV file buffer for testing
  // This is a silent 1-second WAV file (44100 Hz, 16-bit, mono)
  const sampleRate = 44100;
  const duration = 1; // 1 second
  const numSamples = sampleRate * duration;
  const bufferLength = 44 + (numSamples * 2); // WAV header + data
  
  const buffer = Buffer.alloc(bufferLength);
  
  // WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(bufferLength - 8, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // Subchunk1Size
  buffer.writeUInt16LE(1, 20); // AudioFormat (PCM)
  buffer.writeUInt16LE(1, 22); // NumChannels (mono)
  buffer.writeUInt32LE(sampleRate, 24); // SampleRate
  buffer.writeUInt32LE(sampleRate * 2, 28); // ByteRate
  buffer.writeUInt16LE(2, 32); // BlockAlign
  buffer.writeUInt16LE(16, 34); // BitsPerSample
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40); // Subchunk2Size
  
  // Fill with silent audio data (zeros)
  buffer.fill(0, 44);
  
  return buffer;
}

async function testSarvamSTT(apiKeys) {
  if (!apiKeys.sarvamKey) {
    colorLog('⏭️  Skipping Sarvam STT tests (API key not configured)', 'yellow');
    return;
  }

  colorLog('\\n=== Testing Sarvam STT (Audio to Text) ===', 'magenta');
  
  try {
    const testAudioBuffer = createTestAudioBuffer();
    colorLog('📋 Testing with minimal test audio buffer...', 'blue');
    
    const result = await sarvamSTT(testAudioBuffer, 'unknown', {
      mimetype: 'audio/wav',
      model: 'saarika:v2.5'
    });
    
    colorLog('✅ Sarvam STT test successful!', 'green');
    colorLog(`   Transcript: ${result.transcript || 'No transcript returned'}`, 'green');
    colorLog(`   Language: ${result.language_code || 'Unknown'}`, 'green');
    
    return true;
  } catch (error) {
    colorLog('❌ Sarvam STT test failed:', 'red');
    colorLog(`   Error: ${error.message}`, 'red');
    return false;
  }
}

async function testSarvamSTTTranslate(apiKeys) {
  if (!apiKeys.sarvamKey) {
    colorLog('⏭️  Skipping Sarvam STT Translate tests (API key not configured)', 'yellow');
    return;
  }

  colorLog('\\n=== Testing Sarvam STT Translate (Audio to English) ===', 'magenta');
  
  try {
    const testAudioBuffer = createTestAudioBuffer();
    colorLog('📋 Testing with minimal test audio buffer...', 'blue');
    
    const result = await sarvamSTTTranslate(testAudioBuffer, {
      mimetype: 'audio/wav',
      model: 'saaras:v2.5'
    });
    
    colorLog('✅ Sarvam STT Translate test successful!', 'green');
    colorLog(`   English Transcript: ${result.transcript || 'No transcript returned'}`, 'green');
    colorLog(`   Detected Language: ${result.language_code || 'Unknown'}`, 'green');
    
    return true;
  } catch (error) {
    colorLog('❌ Sarvam STT Translate test failed:', 'red');
    colorLog(`   Error: ${error.message}`, 'red');
    return false;
  }
}

async function testElevenLabsSTT(apiKeys) {
  if (!apiKeys.elevenlabsKey) {
    colorLog('⏭️  Skipping ElevenLabs STT tests (API key not configured)', 'yellow');
    return;
  }

  colorLog('\\n=== Testing ElevenLabs STT (Audio/Video to Text) ===', 'magenta');
  
  try {
    const testAudioBuffer = createTestAudioBuffer();
    colorLog('📋 Testing with minimal test audio buffer...', 'blue');
    
    const result = await elevenlabsSTT(testAudioBuffer, 'auto', {
      mimetype: 'audio/wav'
    });
    
    colorLog('✅ ElevenLabs STT test successful!', 'green');
    colorLog(`   Transcript: ${result || 'No transcript returned'}`, 'green');
    
    return true;
  } catch (error) {
    colorLog('❌ ElevenLabs STT test failed:', 'red');
    colorLog(`   Error: ${error.message}`, 'red');
    return false;
  }
}

async function main() {
  colorLog('🎙️  STT Features Test Suite', 'bold');
  colorLog('Testing all three Speech-to-Text features\\n', 'cyan');
  
  // Check environment variables
  const apiKeys = checkEnvironmentVariables();
  
  if (!apiKeys.sarvamKey && !apiKeys.elevenlabsKey) {
    colorLog('\\n❌ No API keys configured. Please set up your .env file with API keys.', 'red');
    process.exit(1);
  }
  
  // Run tests
  const results = {
    sarvamSTT: false,
    sarvamTranslate: false,
    elevenlabsSTT: false
  };
  
  results.sarvamSTT = await testSarvamSTT(apiKeys);
  results.sarvamTranslate = await testSarvamSTTTranslate(apiKeys);
  results.elevenlabsSTT = await testElevenLabsSTT(apiKeys);
  
  // Summary
  colorLog('\\n=== Test Results Summary ===', 'cyan');
  colorLog(`1. Sarvam Audio → Text: ${results.sarvamSTT ? '✅ PASS' : '❌ FAIL'}`, results.sarvamSTT ? 'green' : 'red');
  colorLog(`2. Sarvam Audio → English: ${results.sarvamTranslate ? '✅ PASS' : '❌ FAIL'}`, results.sarvamTranslate ? 'green' : 'red');
  colorLog(`3. ElevenLabs Audio/Video → Text: ${results.elevenlabsSTT ? '✅ PASS' : '❌ FAIL'}`, results.elevenlabsSTT ? 'green' : 'red');
  
  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.values(results).length;
  
  colorLog(`\\n📊 Overall: ${passedTests}/${totalTests} tests passed`, passedTests === totalTests ? 'green' : 'yellow');
  
  if (passedTests === totalTests) {
    colorLog('🎉 All STT features are working correctly!', 'green');
  } else {
    colorLog('⚠️  Some STT features need attention. Check the error messages above.', 'yellow');
  }
}

// Run the test suite
if (require.main === module) {
  main().catch(error => {
    colorLog(`\\n💥 Test suite crashed: ${error.message}`, 'red');
    process.exit(1);
  });
}

module.exports = { 
  checkEnvironmentVariables, 
  testSarvamSTT, 
  testSarvamSTTTranslate, 
  testElevenLabsSTT 
};