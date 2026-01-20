// Test script for video-to-audio extraction
const fs = require('fs');
const path = require('path');

// Simple test to check if ffmpeg is available
console.log('Testing ffmpeg availability...');

try {
  const ffmpeg = require('fluent-ffmpeg');
  console.log('✓ fluent-ffmpeg loaded successfully');
  
  // Try to get ffmpeg path
  ffmpeg.getAvailableCodecs((err, codecs) => {
    if (err) {
      console.log('⚠ ffmpeg may not be properly installed on system:', err.message);
      console.log('Please install ffmpeg on your system for video processing to work.');
    } else {
      console.log('✓ ffmpeg is available and working');
      console.log(`  Found ${Object.keys(codecs).length} available codecs`);
    }
  });
} catch (error) {
  console.log('✗ Failed to load fluent-ffmpeg:', error.message);
}

// List of supported video formats
const supportedVideoFormats = ['.mp4', '.avi', '.mov', '.mkv', '.wmv', '.flv', '.webm'];
console.log('\nSupported video formats for voice cloning:');
supportedVideoFormats.forEach(format => console.log(`  ${format}`));

console.log('\nWhen a user uploads a video file with one of these extensions,');
console.log('the system will automatically extract the audio and convert it to:');
console.log('  - Format: MP3');
console.log('  - Bitrate: 128 kbps');
console.log('  - Frequency: 16 kHz');
console.log('  - Channels: Mono');
console.log('\nThis ensures compatibility with ElevenLabs voice cloning API.');