const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/auth');
const { createSarvamStreamingService } = require('../services/sarvamStreamingService');

// Middleware to check if Sarvam API key is configured
router.use((req, res, next) => {
  if (!process.env.SARVAM_API_KEY) {
    return res.status(500).json({ 
      error: 'SARVAM_API_KEY not configured on server' 
    });
  }
  next();
});

/**
 * POST /api/tts-streaming/generate
 * 
 * Generate speech from text using Sarvam's streaming TTS API.
 * This endpoint establishes a WebSocket connection to Sarvam and streams
 * the audio response back to the client.
 */
router.post('/generate', authenticateToken, async (req, res) => {
  try {
    const { text, language, voice, options = {} } = req.body;

    // Validate required parameters
    if (!text) {
      return res.status(400).json({ message: 'Text is required' });
    }

    if (!language) {
      return res.status(400).json({ message: 'Language is required' });
    }

    // Validate target_language_code is one of the supported languages
    const supportedLanguages = [
      'en-IN', 'hi-IN', 'bn-IN', 'ta-IN', 'te-IN', 
      'kn-IN', 'ml-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN'
    ];
    
    if (!supportedLanguages.includes(language)) {
      return res.status(400).json({ 
        message: `Unsupported language code: ${language}. Supported languages are: ${supportedLanguages.join(', ')}` 
      });
    }

    if (!voice) {
      return res.status(400).json({ message: 'Voice is required' });
    }

    console.log('Streaming TTS request:', { text: text.substring(0, 50) + '...', language, voice });

    // Create Sarvam streaming service
    const sarvamService = createSarvamStreamingService(process.env.SARVAM_API_KEY);

    // Set up response headers for streaming
    res.set({
      'Content-Type': 'audio/mp3',
      'Transfer-Encoding': 'chunked'
    });

    // Get audio stream from Sarvam service
    const audioStream = sarvamService.getAudioStream();

    // Pipe the audio stream to the response
    audioStream.pipe(res);

    // Handle stream errors
    audioStream.on('error', (error) => {
      console.error('Audio stream error:', error);
      if (!res.headersSent) {
        res.status(500).json({ 
          message: 'Failed to generate speech stream',
          error: error.message 
        });
      }
    });

    try {
      // Connect to Sarvam streaming service
      await sarvamService.connect({
        model: 'bulbul:v2',
        sendCompletionEvent: true
      });

      // Configure the TTS parameters
      sarvamService.configure({
        speaker: voice,
        target_language_code: language,
        pitch: options.pitch || 0,
        pace: options.pace || 1.0,
        output_audio_codec: 'mp3',
        output_audio_bitrate: '128k'
      });

      // Send text for conversion
      sarvamService.convert(text);

      // Flush the buffer to ensure all text is processed
      sarvamService.flush();

      // Handle connection errors
      sarvamService.onError = (error) => {
        console.error('Sarvam streaming error:', error);
        if (!res.headersSent) {
          res.status(500).json({ 
            message: 'Sarvam streaming error',
            error: error.message 
          });
        }
      };

      // Handle connection close
      sarvamService.onConnectionClose = (code, reason) => {
        console.log(`Sarvam connection closed: ${code} - ${reason}`);
        // Ensure the response is ended
        if (!res.finished) {
          res.end();
        }
      };

    } catch (connectionError) {
      console.error('Failed to connect to Sarvam streaming service:', connectionError);
      if (!res.headersSent) {
        res.status(500).json({ 
          message: 'Failed to connect to Sarvam streaming service',
          error: connectionError.message 
        });
      }
    }

  } catch (error) {
    console.error('TTS streaming error:', error);
    
    // Only send error response if headers haven't been sent yet
    if (!res.headersSent) {
      res.status(500).json({ 
        message: 'Failed to generate speech stream',
        error: error.message 
      });
    }
  }
});

module.exports = router;