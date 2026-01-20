/**
 * Test Sarvam Streaming TTS Service
 * 
 * This script tests the new Sarvam streaming TTS functionality
 * by connecting to the service and streaming audio for a sample text.
 */

const fs = require('fs');
const path = require('path');
const { createSarvamStreamingService } = require('./services/sarvamStreamingService');

async function testSarvamStreaming() {
  // Check if SARVAM_API_KEY is configured
  if (!process.env.SARVAM_API_KEY) {
    console.error('❌ SARVAM_API_KEY is not configured in environment variables');
    console.log('Please add SARVAM_API_KEY to your .env file');
    return;
  }

  console.log('🧪 Testing Sarvam Streaming TTS Service...');
  
  // Create output file
  const outputPath = path.join(__dirname, 'test-streaming-output.mp3');
  const outputStream = fs.createWriteStream(outputPath);
  
  let chunkCount = 0;
  
  try {
    // Create Sarvam streaming service
    const sarvamService = createSarvamStreamingService(process.env.SARVAM_API_KEY);
    
    // Set up event handlers
    sarvamService.onConnectionOpen = () => {
      console.log('✅ Connected to Sarvam streaming service');
    };
    
    sarvamService.onConnectionClose = (code, reason) => {
      console.log(`🔒 Connection closed: ${code} - ${reason}`);
    };
    
    sarvamService.onError = (error) => {
      console.error('❌ Streaming error:', error.message);
    };
    
    // Get audio stream
    const audioStream = sarvamService.getAudioStream();
    
    // Pipe audio to file
    audioStream.pipe(outputStream);
    
    // Count chunks
    audioStream.on('data', (chunk) => {
      chunkCount++;
      if (chunkCount <= 5) {
        console.log(`🎵 Received audio chunk ${chunkCount}: ${chunk.length} bytes`);
      } else if (chunkCount === 6) {
        console.log('🎵 ... receiving more chunks');
      }
    });
    
    audioStream.on('end', () => {
      console.log(`✅ Audio stream completed. Total chunks: ${chunkCount}`);
      console.log(`💾 Audio saved to: ${outputPath}`);
    });
    
    audioStream.on('error', (error) => {
      console.error('❌ Audio stream error:', error.message);
    });
    
    // Connect to Sarvam
    console.log('🔗 Connecting to Sarvam streaming service...');
    await sarvamService.connect({
      model: 'bulbul:v2',
      sendCompletionEvent: true
    });
    
    // Configure TTS
    console.log('⚙️  Configuring TTS parameters...');
    sarvamService.configure({
      speaker: 'anushka',
      target_language_code: 'en-IN',
      pitch: 0,
      pace: 1.0,
      output_audio_codec: 'mp3',
      output_audio_bitrate: '128k'
    });
    
    // Send text for conversion
    const sampleText = "Welcome to Sarvam AI's streaming text-to-speech service. " +
                      "This is a demonstration of real-time audio generation with low latency. " +
                      "The audio is being streamed progressively as it's generated, " +
                      "allowing for immediate playback of long texts.";
    
    console.log('📝 Sending text for conversion...');
    sarvamService.convert(sampleText);
    
    // Flush buffer
    console.log('🔄 Flushing buffer...');
    sarvamService.flush();
    
    // Wait for completion or timeout
    console.log('⏳ Waiting for audio stream to complete...');
    
    // Set a timeout to close the connection if it takes too long
    const timeout = setTimeout(() => {
      console.log('⏰ Test timeout reached. Closing connection...');
      sarvamService.close();
    }, 30000); // 30 second timeout
    
    // Wait for the stream to end
    await new Promise((resolve) => {
      audioStream.on('end', () => {
        clearTimeout(timeout);
        resolve();
      });
      
      audioStream.on('error', () => {
        clearTimeout(timeout);
        resolve();
      });
    });
    
    console.log('🎉 Sarvam streaming test completed!');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    
    // Clean up
    if (outputStream) {
      outputStream.end();
      // Remove incomplete file
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
    }
  }
}

// Run the test
if (require.main === module) {
  // Load environment variables
  require('dotenv').config({ path: path.join(__dirname, '.env') });
  
  testSarvamStreaming()
    .then(() => {
      console.log('\n✅ Sarvam streaming test finished');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌ Sarvam streaming test failed:', error);
      process.exit(1);
    });
}

module.exports = { testSarvamStreaming };