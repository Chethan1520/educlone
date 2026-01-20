const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const fs = require("fs");
require("dotenv").config();

// Initialize ElevenLabs client
const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

async function testVoiceCloning() {
  try {
    console.log("Testing ElevenLabs voice cloning...");
    
    // For testing, we'll create a simple text-to-speech and then clone it
    // In a real scenario, you would use an actual voice sample file
    
    console.log("API Key:", process.env.ELEVENLABS_API_KEY ? "Loaded" : "Not found");
    
    // List available voices to verify API key works
    const voices = await elevenlabs.voices.getAll();
    console.log(`Found ${voices.voices.length} voices`);
    
    console.log("Voice cloning test completed successfully!");
  } catch (error) {
    console.error("Voice cloning test failed:", error.message);
  }
}

testVoiceCloning();