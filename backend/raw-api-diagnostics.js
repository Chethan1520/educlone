// Raw API diagnostic script for ElevenLabs
require('dotenv').config();
const https = require('https');

console.log('=== Raw ElevenLabs API Diagnostics ===\n');

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ API key not set');
  process.exit(1);
}

console.log('API Key:', `${apiKey.substring(0, 10)}...${apiKey.slice(-5)}`);

// Function to make HTTP requests
function makeRequest(options, postData) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        try {
          const jsonData = JSON.parse(data);
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: jsonData
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: data
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (postData) {
      req.write(postData);
    }
    
    req.end();
  });
}

// Test 1: Get voices using raw API
console.log('\n1. Testing voices endpoint with raw API...');

const voicesOptions = {
  hostname: 'api.elevenlabs.io',
  port: 443,
  path: '/v1/voices',
  method: 'GET',
  headers: {
    'xi-api-key': apiKey,
    'Content-Type': 'application/json'
  }
};

makeRequest(voicesOptions)
  .then(response => {
    console.log('Status:', response.statusCode);
    
    if (response.statusCode === 200) {
      console.log('✅ Voices fetched successfully');
      console.log('Voice count:', response.data.voices.length);
      
      // Show first few voices with their actual IDs
      console.log('\nFirst 3 voices:');
      response.data.voices.slice(0, 3).forEach((voice, index) => {
        console.log(`  ${index + 1}. ${voice.name} (${voice.voice_id}) - ${voice.category}`);
      });
      
      // Test TTS with the first voice
      if (response.data.voices.length > 0) {
        const testVoice = response.data.voices[0];
        console.log(`\n2. Testing TTS with ${testVoice.name} (${testVoice.voice_id})...`);
        
        const ttsOptions = {
          hostname: 'api.elevenlabs.io',
          port: 443,
          path: `/v1/text-to-speech/${testVoice.voice_id}`,
          method: 'POST',
          headers: {
            'xi-api-key': apiKey,
            'Content-Type': 'application/json'
            // Note: Do NOT set Content-Length, Node.js will set it automatically
          }
        };
        
        const ttsData = JSON.stringify({
          text: "This is a diagnostic test using the raw ElevenLabs API.",
          model_id: "eleven_flash_v2_5",
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75
          }
        });
        
        makeRequest(ttsOptions, ttsData)
          .then(ttsResponse => {
            console.log('TTS Status:', ttsResponse.statusCode);
            if (ttsResponse.statusCode === 200) {
              console.log('✅ TTS generation successful');
              console.log('Response type:', typeof ttsResponse.data);
            } else {
              console.log('❌ TTS generation failed');
              console.log('Response:', JSON.stringify(ttsResponse.data, null, 2));
            }
          })
          .catch(ttsError => {
            console.log('❌ TTS request failed:');
            console.log('Error:', ttsError.message);
          });
      }
    } else {
      console.log('❌ Voices fetch failed');
      console.log('Response:', JSON.stringify(response.data, null, 2));
    }
  })
  .catch(error => {
    console.log('❌ Request failed:');
    console.log('Error:', error.message);
  });