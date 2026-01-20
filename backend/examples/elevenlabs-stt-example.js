/**
 * Example usage of ElevenLabs Speech-to-Text API with scribe_v1 model
 * 
 * This example demonstrates how to use the elevenlabsSTTWithScribe function
 * to transcribe audio files using the ElevenLabs API.
 * 
 * Prerequisites:
 * 1. Set ELEVENLABS_API_KEY environment variable
 * 2. Have a WAV or MP3 audio file ready for transcription
 * 
 * Usage:
 * node examples/elevenlabs-stt-example.js
 */

require('dotenv').config();
const { elevenlabsSTTWithScribe } = require('../services/sttService');
const path = require('path');

async function main() {
  try {
    // Example audio file path - replace with your actual file path
    const audioFilePath = path.join(__dirname, '..', '..', 'test-audio.wav');
    
    console.log('=== ElevenLabs Speech-to-Text Example ===');
    console.log(`Audio file: ${audioFilePath}`);
    console.log('Model: scribe_v1');
    console.log('Language: Auto-detect');
    console.log('==========================================\n');

    // Call the ElevenLabs STT function
    const transcribedText = await elevenlabsSTTWithScribe(audioFilePath);
    
    console.log('\n=== Transcription Result ===');
    console.log(transcribedText);
    console.log('=============================');

  } catch (error) {
    console.error('\n=== Error ===');
    console.error('Error:', error.message);
    console.error('==============');
    
    // Exit with error code
    process.exit(1);
  }
}

// Run the example
if (require.main === module) {
  main();
}

module.exports = { main };
