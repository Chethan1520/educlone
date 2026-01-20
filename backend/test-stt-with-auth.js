#!/usr/bin/env node

/**
 * Test STT endpoints with proper authentication
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:5000/api';

// Test credentials - using test user
const TEST_USER = {
  email: 'testuser@test.com',
  password: 'test123456'
};

// Create a simple test audio file
function createTestWavFile() {
  const sampleRate = 44100;
  const duration = 1; // 1 second
  const numSamples = sampleRate * duration;
  const bufferLength = 44 + (numSamples * 2);
  
  const buffer = Buffer.alloc(bufferLength);
  
  // WAV header
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(bufferLength - 8, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples * 2, 40);
  
  // Fill with silent audio data
  buffer.fill(0, 44);
  
  return buffer;
}

async function loginUser() {
  try {
    console.log('🔐 Attempting to login user...');
    
    const response = await axios.post(`${BASE_URL}/auth/login`, TEST_USER);
    
    if (response.data && response.data.token) {
      console.log('✅ Login successful!');
      return response.data.token;
    } else {
      throw new Error('No token received');
    }
  } catch (error) {
    console.error('❌ Login failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    return null;
  }
}

async function testSTTWithAuth(token) {
  try {
    console.log('\\n🧪 Testing STT endpoint with authentication...');
    
    // Create test audio
    const audioBuffer = createTestWavFile();
    const tempFilePath = path.join(__dirname, 'temp_auth_test_audio.wav');
    fs.writeFileSync(tempFilePath, audioBuffer);
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(tempFilePath), {
      filename: 'test_audio.wav',
      contentType: 'audio/wav'
    });
    formData.append('engine', 'sarvam');
    formData.append('languageType', 'Indian');
    
    console.log('📡 Sending authenticated request to /api/stt/transcribe...');
    
    const response = await axios.post(`${BASE_URL}/stt/transcribe`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      },
      timeout: 30000
    });
    
    console.log('✅ STT endpoint response:', response.data);
    
    // Clean up
    fs.unlinkSync(tempFilePath);
    return true;
    
  } catch (error) {
    console.error('❌ STT endpoint test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    
    // Clean up even on error
    const tempFilePath = path.join(__dirname, 'temp_auth_test_audio.wav');
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
    return false;
  }
}

async function testSTTTranslateWithAuth(token) {
  try {
    console.log('\\n🧪 Testing STT translate endpoint with authentication...');
    
    // Create test audio
    const audioBuffer = createTestWavFile();
    const tempFilePath = path.join(__dirname, 'temp_auth_test_translate.wav');
    fs.writeFileSync(tempFilePath, audioBuffer);
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(tempFilePath), {
      filename: 'test_audio.wav',
      contentType: 'audio/wav'
    });
    
    console.log('📡 Sending authenticated request to /api/stt/transcribe-translate...');
    
    const response = await axios.post(`${BASE_URL}/stt/transcribe-translate`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      },
      timeout: 30000
    });
    
    console.log('✅ STT translate endpoint response:', response.data);
    
    // Clean up
    fs.unlinkSync(tempFilePath);
    return true;
    
  } catch (error) {
    console.error('❌ STT translate endpoint test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    
    // Clean up even on error
    const tempFilePath = path.join(__dirname, 'temp_auth_test_translate.wav');
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
    return false;
  }
}

async function testElevenLabsSTTWithAuth(token) {
  try {
    console.log('\\n🧪 Testing ElevenLabs STT endpoint with authentication...');
    
    // Create test audio
    const audioBuffer = createTestWavFile();
    const tempFilePath = path.join(__dirname, 'temp_auth_test_elevenlabs.wav');
    fs.writeFileSync(tempFilePath, audioBuffer);
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(tempFilePath), {
      filename: 'test_audio.wav',
      contentType: 'audio/wav'
    });
    formData.append('engine', 'elevenlabs');
    formData.append('languageType', 'International');
    
    console.log('📡 Sending authenticated request to /api/stt/transcribe...');
    
    const response = await axios.post(`${BASE_URL}/stt/transcribe`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': `Bearer ${token}`
      },
      timeout: 30000
    });
    
    console.log('✅ ElevenLabs STT endpoint response:', response.data);
    
    // Clean up
    fs.unlinkSync(tempFilePath);
    return true;
    
  } catch (error) {
    console.error('❌ ElevenLabs STT endpoint test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    
    // Clean up even on error
    const tempFilePath = path.join(__dirname, 'temp_auth_test_elevenlabs.wav');
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
    return false;
  }
}

async function main() {
  console.log('🔍 Testing STT endpoints with authentication...\\n');
  
  // Step 1: Login
  const token = await loginUser();
  if (!token) {
    console.error('\\n❌ Cannot proceed without authentication token');
    console.log('\\n💡 Tips to fix authentication:');
    console.log('   1. Make sure the user credentials are correct');
    console.log('   2. Check if the user exists in the database');
    console.log('   3. Verify the password is correct');
    return;
  }
  
  // Step 2: Test all STT features
  const results = {
    sarvamSTT: false,
    sarvamTranslate: false,
    elevenlabsSTT: false
  };
  
  results.sarvamSTT = await testSTTWithAuth(token);
  results.sarvamTranslate = await testSTTTranslateWithAuth(token);
  results.elevenlabsSTT = await testElevenLabsSTTWithAuth(token);
  
  // Summary
  console.log('\\n=== Final Test Results ===');
  console.log(`1. Sarvam STT (Indian): ${results.sarvamSTT ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`2. Sarvam Translate (Indian→English): ${results.sarvamTranslate ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`3. ElevenLabs STT (International): ${results.elevenlabsSTT ? '✅ PASS' : '❌ FAIL'}`);
  
  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.values(results).length;
  
  console.log(`\\n📊 Overall: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 All STT features are working correctly with authentication!');
  } else {
    console.log('⚠️  Some STT features failed. Check the error messages above.');
  }
}

if (require.main === module) {
  main().catch(console.error);
}