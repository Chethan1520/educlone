// Test script to replicate the exact voice cloning process from the frontend
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const { cloneVoice } = require('./services/voiceCloningService');
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");

console.log('=== Voice Cloning Frontend Simulation ===\n');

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

// Simulate file upload middleware
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

// Create a mock request object
async function simulateVoiceCloning() {
  try {
    console.log('\n--- Simulating Voice Cloning Request ---');
    
    // Create a simple test audio buffer
    const testAudioBuffer = Buffer.from('RIFF$\0\0\0WAVEfmt \x10\0\0\0\x01\0\x01\0D\xac\0\0\x88X\x01\0\x02\0\x10\0data\0\0\0\0', 'binary');
    
    // Mock file object (similar to what multer creates)
    const mockFile = {
      buffer: testAudioBuffer,
      originalname: 'test.wav',
      mimetype: 'audio/wav',
      size: testAudioBuffer.length
    };
    
    // Mock request object
    const mockReq = {
      files: {
        audio: mockFile
      },
      body: {
        custom_name: 'Arun' // This is what the frontend sends
      },
      user: {
        _id: 'test-user-id'
      }
    };
    
    console.log('Testing voice cloning with custom name: "Arun"');
    console.log('File details:', {
      name: mockFile.originalname,
      size: mockFile.size,
      mimetype: mockFile.mimetype
    });
    
    // Call the cloneVoice function directly
    const voiceId = await cloneVoice(
      mockFile.buffer, 
      mockFile.originalname, 
      mockReq.user._id, 
      mockReq.body.custom_name
    );
    
    console.log('✅ Voice cloning successful!');
    console.log('Voice ID:', voiceId);
    
    console.log('\n=== Test Complete ===');
    
  } catch (error) {
    console.log('❌ Voice cloning failed:', error.message);
    console.log('Error stack:', error.stack);
  }
}

simulateVoiceCloning();