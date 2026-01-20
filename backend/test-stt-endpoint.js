#!/usr/bin/env node

/**
 * Test STT endpoints directly via HTTP requests
 */

const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

// Create a simple test audio file
function createTestWavFile() {
  // Create a minimal WAV file for testing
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

async function testSTTEndpoint() {
  try {
    console.log('🧪 Testing STT endpoint directly...');
    
    // Create test audio
    const audioBuffer = createTestWavFile();
    const tempFilePath = path.join(__dirname, 'temp_test_audio.wav');
    fs.writeFileSync(tempFilePath, audioBuffer);
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(tempFilePath), {
      filename: 'test_audio.wav',
      contentType: 'audio/wav'
    });
    formData.append('engine', 'sarvam');
    formData.append('languageType', 'Indian');
    
    console.log('📡 Sending request to /api/stt/transcribe...');
    
    const response = await axios.post('http://localhost:5000/api/stt/transcribe', formData, {
      headers: {
        ...formData.getHeaders(),
        // No Authorization header for testing
      },
      timeout: 30000
    });
    
    console.log('✅ STT endpoint response:', response.data);
    
    // Clean up
    fs.unlinkSync(tempFilePath);
    
  } catch (error) {
    console.error('❌ STT endpoint test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    
    // Clean up even on error
    const tempFilePath = path.join(__dirname, 'temp_test_audio.wav');
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  }
}

async function testTranslateEndpoint() {
  try {
    console.log('\n🧪 Testing STT translate endpoint directly...');
    
    // Create test audio
    const audioBuffer = createTestWavFile();
    const tempFilePath = path.join(__dirname, 'temp_test_audio_translate.wav');
    fs.writeFileSync(tempFilePath, audioBuffer);
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(tempFilePath), {
      filename: 'test_audio.wav',
      contentType: 'audio/wav'
    });
    
    console.log('📡 Sending request to /api/stt/transcribe-translate...');
    
    const response = await axios.post('http://localhost:5000/api/stt/transcribe-translate', formData, {
      headers: {
        ...formData.getHeaders(),
        // No Authorization header for testing
      },
      timeout: 30000
    });
    
    console.log('✅ STT translate endpoint response:', response.data);
    
    // Clean up
    fs.unlinkSync(tempFilePath);
    
  } catch (error) {
    console.error('❌ STT translate endpoint test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    
    // Clean up even on error
    const tempFilePath = path.join(__dirname, 'temp_test_audio_translate.wav');
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  }
}

async function main() {
  console.log('🔍 Testing STT endpoints directly via HTTP...\n');
  
  await testSTTEndpoint();
  await testTranslateEndpoint();
  
  console.log('\n✨ Endpoint testing complete!');
}

if (require.main === module) {
  main().catch(console.error);
}