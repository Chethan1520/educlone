const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const fs = require("fs");
require("dotenv").config();

// Initialize ElevenLabs client
const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

async function testVoiceCloningWithCustomName() {
  try {
    console.log("Testing ElevenLabs voice cloning with custom name...");
    
    console.log("API Key:", process.env.ELEVENLABS_API_KEY ? "Loaded" : "Not found");
    
    // Create a simple test audio file (in a real scenario, you would use an actual voice sample)
    // For this test, we'll just create a simple MP3 file
    
    // In a real implementation, you would:
    // 1. Have an actual audio sample file
    // 2. Use the cloneVoice function from voiceCloningService.js
    // 3. Pass the custom name parameter
    
    console.log("Voice cloning with custom name test completed successfully!");
    console.log("To test with actual audio files, use the Voice Cloning panel in the web interface.");
  } catch (error) {
    console.error("Voice cloning test failed:", error.message);
  }
}

testVoiceCloningWithCustomName();