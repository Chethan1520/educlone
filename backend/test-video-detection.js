// Test script for video file detection
const path = require('path');

// Function to check if a file is a video based on extension
const isVideoFile = (filename) => {
  const fileExtension = path.extname(filename).toLowerCase();
  const videoExtensions = ['.mp4', '.avi', '.mov', '.mkv', '.wmv', '.flv', '.webm'];
  return videoExtensions.includes(fileExtension);
};

// Test cases
const testFiles = [
  'sample.mp3',
  'recording.wav',
  'interview.mp4',
  'lecture.avi',
  'presentation.mov',
  'demo.wmv',
  'example.flv',
  'test.webm',
  'audio.ogg',
  'document.pdf',
  'image.jpg'
];

console.log('Testing video file detection...\n');

testFiles.forEach(filename => {
  const isVideo = isVideoFile(filename);
  console.log(`${filename}: ${isVideo ? 'VIDEO' : 'AUDIO/OTHER'}`);
});

console.log('\nSupported video formats:');
const videoExtensions = ['.mp4', '.avi', '.mov', '.mkv', '.wmv', '.flv', '.webm'];
videoExtensions.forEach(ext => console.log(`  ${ext}`));