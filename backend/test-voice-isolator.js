/**
 * Test script for ElevenLabs Voice Isolator API
 * 
 * This script demonstrates how to use the voice isolator service
 * to isolate speech from background noise in audio files.
 * 
 * Prerequisites:
 * 1. Set ELEVENLABS_API_KEY environment variable
 * 2. Have an audio or video file ready for processing
 * 
 * Usage:
 * node test-voice-isolator.js <path-to-audio-file>
 */

require('dotenv').config();
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

async function testVoiceIsolator() {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY;
    
    if (!apiKey) {
      console.log('ELEVENLABS_API_KEY is not set');
      return;
    }
    
    console.log('Testing ElevenLabs Voice Isolator API...');
    
    // Create a simple test file (just some silence)
    const testBuffer = Buffer.alloc(44100 * 2 * 2, 0); // 2 seconds of silence (44.1kHz, 16-bit, stereo)
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', testBuffer, {
      filename: 'test.wav',
      contentType: 'audio/wav'
    });
    formData.append('file_format', 'other');
    
    console.log('Sending test request...');
    
    // Test the API with a simple request
    const response = await axios.post('https://api.elevenlabs.io/v1/audio-isolation', formData, {
      headers: {
        'xi-api-key': apiKey,
        ...formData.getHeaders()
      },
      responseType: 'arraybuffer',
      timeout: 300000 // 5 minutes
    });
    
    console.log('API test successful');
    console.log('Response status:', response.status);
    console.log('Response data length:', response.data.length);
  } catch (error) {
    console.error('API test failed:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Status Text:', error.response.statusText);
      console.error('Headers:', error.response.headers);
      
      // Try to parse error response
      if (Buffer.isBuffer(error.response.data)) {
        try {
          const errorText = error.response.data.toString();
          console.error('Error response (first 1000 chars):', errorText.substring(0, 1000));
        } catch (e) {
          console.error('Could not parse error response');
        }
      }
    }
  }
}

testVoiceIsolator();
