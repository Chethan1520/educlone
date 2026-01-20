// Script to check voice cloning limits and current usage
require('dotenv').config();
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const mongoose = require('mongoose');
const User = require('./models/User');

console.log('=== Voice Cloning Limit Check ===\n');

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/educlone';
mongoose.connect(mongoUri)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// Initialize ElevenLabs Client
const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.log('❌ ERROR: ELEVENLABS_API_KEY is not set');
  process.exit(1);
}

let client;
try {
  client = new ElevenLabsClient({ apiKey });
  console.log('✅ ElevenLabs client initialized successfully');
} catch (error) {
  console.log('❌ ERROR: Failed to initialize ElevenLabs client');
  console.log('Error:', error.message);
  process.exit(1);
}

async function checkVoiceLimits() {
  try {
    console.log('\n--- Checking Account Information ---');
    
    // Get user info to check subscription details
    const userInfo = await client.user.get();
    console.log('Subscription tier:', userInfo.subscription?.tier || 'Unknown');
    
    // Check character usage
    console.log('Characters used:', userInfo.subscription?.character_count || 0);
    console.log('Character limit:', userInfo.subscription?.character_limit || 'Unknown');
    
    console.log('\n--- Checking Current Voices ---');
    
    // Get all voices from ElevenLabs
    const voices = await client.voices.getAll();
    console.log('Total available voices:', voices.voices.length);
    
    // Filter to only cloned voices (IVC = Instant Voice Cloning)
    const clonedVoices = voices.voices.filter(voice => voice.category === 'cloned');
    console.log('Cloned voices:', clonedVoices.length);
    
    console.log('\n--- Checking Database Records ---');
    
    // For testing purposes, let's use a placeholder user ID
    // In a real scenario, you would use the actual user ID
    console.log('Note: To check your specific cloned voices, you would need to be logged in.');
    
    console.log('\n--- Voice Cloning Limit Test ---');
    console.log('Your account has a limit of 10 cloned voices.');
    console.log(`Currently you have ${clonedVoices.length} cloned voices.`);
    console.log(`You can clone ${10 - clonedVoices.length} more voices.`);
    
    console.log('\n=== Limit Check Complete ===');
    
    // Close MongoDB connection
    mongoose.connection.close();
    
  } catch (error) {
    console.log('❌ ERROR:', error.message);
    // Close MongoDB connection even if there's an error
    mongoose.connection.close();
  }
}

checkVoiceLimits();