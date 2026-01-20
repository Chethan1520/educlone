const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const authMiddleware = require('../middleware/auth');
const { sarvamTTS, elevenlabsTTS } = require('../services/ttsService');
const documentService = require('../services/documentService');
const { saveAudioFile } = require('../services/audioStorageService');
const User = require('../models/User');
const multer = require('multer');

// Multer configuration (match server.js limits)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

// Enhanced endpoint for file upload with document processing
router.post('/generate-file', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    // Debug logging
    console.log('File upload request received');
    console.log('Request file:', req.file ? req.file.originalname : 'No file');
    console.log('Request body:', req.body);

    if (!req.file) {
      console.log('No file found in request');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { engine, language, voice, options } = req.body;
    // Create a file object compatible with the existing code
    const file = {
      name: req.file.originalname,
      size: req.file.size,
      mimetype: req.file.mimetype,
      data: req.file.buffer,
      buffer: req.file.buffer
    };

    console.log('File details:', {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      dataType: typeof file.data,
      dataLength: file.data ? file.data.length : 'undefined',
      isBuffer: Buffer.isBuffer(file.data)
    });

    // Validate file
    const validation = documentService.validateFile(file, 10); // 10MB limit
    if (!validation.valid) {
      console.log('File validation failed:', validation.error);
      return res.status(400).json({ message: validation.error });
    }

    let text = '';

    try {
      // Extract text from document using document service
      console.log('Extracting text from document...');

      // Try different methods to get the file buffer
      let fileBuffer = null;

      // Method 1: Check if file.data exists and has content
      if (file.data && Buffer.isBuffer(file.data) && file.data.length > 0) {
        console.log('Using file.data buffer');
        fileBuffer = file.data;
      }
      // Method 2: Try reading from temp file path
      else if (file.tempFilePath && require('fs').existsSync(file.tempFilePath)) {
        console.log('Reading from temp file:', file.tempFilePath);
        fileBuffer = require('fs').readFileSync(file.tempFilePath);
        console.log('Temp file buffer length:', fileBuffer.length);
      }
      // Method 3: Try accessing file.data even if it appears empty (sometimes it still works)
      else if (file.data && Buffer.isBuffer(file.data)) {
        console.log('Attempting to use file.data buffer despite zero length');
        fileBuffer = file.data;
      }
      // Method 4: Try to access file buffer through different property names
      else if (file.buffer) {
        console.log('Using file.buffer');
        fileBuffer = file.buffer;
      }
      else {
        console.error('No valid file buffer found. Available properties:', Object.keys(file));
        throw new Error('No valid file buffer found. Please try uploading the file again.');
      }

      // Additional validation
      if (!fileBuffer || fileBuffer.length === 0) {
        throw new Error('File buffer is empty. The file may not have been uploaded properly.');
      }

      console.log('Final buffer length:', fileBuffer.length);
      text = await documentService.extractText(fileBuffer, file.mimetype, file.name);

      console.log('Raw extracted text:', JSON.stringify(text.substring(0, 200)));

      // Clean text for TTS
      text = documentService.cleanTextForTTS(text);

      console.log('Cleaned text:', JSON.stringify(text.substring(0, 200)));

      if (!text.trim()) {
        return res.status(400).json({
          message: 'No readable text content found in the uploaded document'
        });
      }

      console.log('Extracted text length:', text.length);

      // Limit text length for TTS (e.g., 10,000 characters)
      if (text.length > 10000) {
        text = text.substring(0, 10000) + '...';
        console.log('Text truncated to 10,000 characters for TTS processing');
      }

    } catch (extractError) {
      console.error('Document processing error:', extractError);
      return res.status(400).json({
        message: `Document processing failed: ${extractError.message}`
      });
    }

    // Validate TTS parameters
    if (!engine || !language || !voice) {
      return res.status(400).json({ message: 'Missing required TTS parameters' });
    }

    console.log('Generating speech with:', { engine, language, voice });

    let audioBuffer;
    try {
      if (engine === 'sarvam') {
        if (!process.env.SARVAM_API_KEY) {
          return res.status(400).json({ message: 'SARVAM_API_KEY is not configured on the server' });
        }
        audioBuffer = await sarvamTTS(text, language, voice, JSON.parse(options || '{}'));
      } else if (engine === 'elevenlabs') {
        // For ElevenLabs, check if it's a cloned voice and use the correct API key
        let apiKey = process.env.ELEVENLABS_API_KEY;

        // Check if the user has this voice in their cloned voices
        if (req.user && req.user.clonedVoices) {
          const clonedVoice = req.user.clonedVoices.find(v => v.voiceId === voice);
          if (clonedVoice) {
            const { getApiKeyByIndex } = require('../services/voiceCloningService');
            const apiKeyIndex = clonedVoice.apiKeyIndex || 0;
            apiKey = getApiKeyByIndex(apiKeyIndex);
            console.log(`Using API key index ${apiKeyIndex} for cloned voice ${voice}`);
          }
        }

        if (!apiKey) {
          return res.status(400).json({ message: 'ELEVENLABS_API_KEY is not configured on the server' });
        }
        audioBuffer = await elevenlabsTTS(text, language, voice, JSON.parse(options || '{}'), apiKey);
      } else {
        return res.status(400).json({ message: 'Invalid engine specified' });
      }
    } catch (ttsError) {
      console.error(`${engine} TTS service error:`, ttsError);
      return res.status(500).json({
        message: `TTS service error: ${ttsError.message}`,
        service: engine
      });
    }

    // Save audio file and metadata
    const fileMetadata = await saveAudioFile(
      req.user._id.toString(), // Convert ObjectId to string
      audioBuffer,
      null, // No voiceId for regular TTS
      null, // No uiName for regular TTS
      language,
      text.substring(0, 500) + (text.length > 500 ? '...' : '') // Save first 500 chars
    );

    // Save to history with document info
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'tts',
          text: text.substring(0, 500) + (text.length > 500 ? '...' : ''), // Save first 500 chars
          language,
          voice,
          fileName: file.name,
          fileType: file.mimetype,
          date: new Date()
        }
      }
    });

    console.log('Speech generation completed successfully');

    // Save audio file and metadata
    const documentFileMetadata = await saveAudioFile(
      req.user._id.toString(), // Convert ObjectId to string
      audioBuffer,
      null, // No voiceId for regular TTS
      null, // No uiName for regular TTS
      language,
      text.substring(0, 500) + (text.length > 500 ? '...' : '') // Save first 500 chars
    );

    res.set({
      'Content-Type': 'audio/wav',
      'Content-Disposition': `attachment; filename="speech-${file.name.split('.')[0]}.wav"`
    });

    res.send(audioBuffer);
  } catch (error) {
    console.error('TTS file processing error:', error);
    res.status(500).json({
      message: 'Failed to generate speech from document',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { engine, text, language, voice, options } = req.body;

    if (!text || !language || !voice) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    if (engine === 'sarvam' && !process.env.SARVAM_API_KEY) {
      return res.status(400).json({ message: 'SARVAM_API_KEY is not configured on the server' });
    }
    if (engine === 'elevenlabs' && !process.env.ELEVENLABS_API_KEY) {
      return res.status(400).json({ message: 'ELEVENLABS_API_KEY is not configured on the server' });
    }

    // Validate target_language_code is one of the supported languages for Sarvam
    if (engine === 'sarvam') {
      const supportedLanguages = [
        'en-IN', 'hi-IN', 'bn-IN', 'ta-IN', 'te-IN',
        'kn-IN', 'ml-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN'
      ];

      if (!supportedLanguages.includes(language)) {
        return res.status(400).json({
          message: `Unsupported language code: ${language}. Supported languages are: ${supportedLanguages.join(', ')}`
        });
      }
    }

    // Generate speech using the appropriate service
    let audioBuffer;
    if (engine === 'sarvam') {
      audioBuffer = await sarvamTTS(text, language, voice, options);
    } else {
      // For ElevenLabs, check if it's a cloned voice and use the correct API key
      let apiKey = process.env.ELEVENLABS_API_KEY;

      // Check if the user has this voice in their cloned voices
      if (req.user && req.user.clonedVoices) {
        const clonedVoice = req.user.clonedVoices.find(v => v.voiceId === voice);
        if (clonedVoice) {
          const { getApiKeyByIndex } = require('../services/voiceCloningService');
          const apiKeyIndex = clonedVoice.apiKeyIndex || 0;
          apiKey = getApiKeyByIndex(apiKeyIndex);
          console.log(`Using API key index ${apiKeyIndex} for cloned voice ${voice}`);
        }
      }

      audioBuffer = await elevenlabsTTS(text, language, voice, options, apiKey);
    }

    // Save audio file and metadata
    const simpleFileMetadata = await saveAudioFile(
      req.user._id.toString(), // Convert ObjectId to string
      audioBuffer,
      null, // No voiceId for regular TTS
      null, // No uiName for regular TTS
      language,
      text.substring(0, 500) + (text.length > 500 ? '...' : '') // Save first 500 chars
    );

    // Save to history
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'tts',
          text,
          language,
          voice,
          date: new Date()
        }
      }
    });

    res.set({
      'Content-Type': engine === 'sarvam' ? 'audio/wav' : 'audio/mpeg',
      'Content-Disposition': 'inline; filename="speech.wav"'
    });

    res.send(audioBuffer);
  } catch (error) {
    console.error('TTS generation error:', error);
    const status = error?.response?.status || 500;
    let body = { message: 'Failed to generate speech' };
    try {
      if (error?.response?.data) {
        const raw = Buffer.isBuffer(error.response.data)
          ? error.response.data.toString()
          : error.response.data;
        body = typeof raw === 'string' ? { message: raw } : raw;
      } else if (error?.message) {
        body = { message: error.message };
      }
    } catch (_) {
      // fall back to default body
    }
    res.status(status).json(body);
  }
});

module.exports = router;