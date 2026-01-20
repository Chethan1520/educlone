// Script to create a simple test audio file
const fs = require('fs');
const path = require('path');

// Create a simple WAV file header for a silent 1-second audio
// This is a minimal WAV file that should be accepted by the API
function createSimpleWavHeader() {
  const header = Buffer.alloc(44);
  
  // RIFF identifier
  header.write('RIFF', 0);
  // File length (placeholder, will be filled later)
  header.writeUInt32LE(36, 4);
  // WAVE identifier
  header.write('WAVE', 8);
  // Format chunk identifier
  header.write('fmt ', 12);
  // Format chunk length
  header.writeUInt32LE(16, 16);
  // Sample format (1 is PCM)
  header.writeUInt16LE(1, 20);
  // Channel count (1 - mono)
  header.writeUInt16LE(1, 22);
  // Sample rate (44100 Hz)
  header.writeUInt32LE(44100, 24);
  // Byte rate (44100 * 1 * 2 = 88200)
  header.writeUInt32LE(88200, 28);
  // Block align (1 * 2 = 2)
  header.writeUInt16LE(2, 32);
  // Bits per sample (16 bit)
  header.writeUInt16LE(16, 34);
  // Data chunk identifier
  header.write('data', 36);
  // Data chunk length (placeholder)
  header.writeUInt32LE(0, 40);
  
  return header;
}

// Create a minimal WAV file with 1 second of silence
function createTestAudioFile() {
  const header = createSimpleWavHeader();
  
  // 1 second of silence (44100 samples * 2 bytes per sample)
  const dataSize = 44100 * 2;
  const audioData = Buffer.alloc(dataSize, 0); // Silence (all zeros)
  
  // Update file length in header
  header.writeUInt32LE(36 + dataSize, 4);
  // Update data chunk length
  header.writeUInt32LE(dataSize, 40);
  
  // Write the file
  const filePath = path.join(__dirname, 'test-audio.wav');
  fs.writeFileSync(filePath, Buffer.concat([header, audioData]));
  
  console.log(`Created test audio file: ${filePath}`);
  console.log(`File size: ${36 + dataSize} bytes`);
}

// Run the function
createTestAudioFile();