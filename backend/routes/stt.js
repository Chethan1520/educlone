
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const { sarvamSTT, elevenlabsSTT, sarvamSTTTranslate, elevenlabsSTTWithScribe } = require('../services/sttService');

// Configure multer locally for this router (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});
const User = require('../models/User');

// POST /stt/transcribe-translate: Indian language speech to English text
router.post('/transcribe-translate', authMiddleware, upload.single('audio'), async (req, res) => {
  try {
    console.log('STT translate request received');
    console.log('Request file:', req.file ? 'File present' : 'No file');
    
    if (!req.file) {
      console.log('No audio file found in request');
      return res.status(400).json({ message: 'No audio file provided' });
    }
    
    const audioFile = req.file;
    console.log('Audio file details:', {
      name: audioFile.originalname,
      size: audioFile.size,
      mimetype: audioFile.mimetype,
      bufferType: typeof audioFile.buffer,
      bufferLength: audioFile.buffer ? audioFile.buffer.length : 'N/A',
      tempFilePath: audioFile.path || 'N/A'
    });
    
    // Use the actual file data buffer or temp file path
    let audioBuffer;
    if (audioFile.buffer && audioFile.buffer.length > 0) {
      audioBuffer = audioFile.buffer;
      console.log('Using direct audio buffer, size:', audioBuffer.length);
    } else if (audioFile.path) {
      // Read from temp file if data buffer is empty
      const fs = require('fs');
      audioBuffer = fs.readFileSync(audioFile.path);
      console.log('Read from temp file, size:', audioBuffer.length);
    } else {
      console.error('No audio data or temp file available');
      return res.status(400).json({ message: 'Invalid audio file data' });
    }
    
    const sttResult = await sarvamSTTTranslate(audioBuffer, { mimetype: audioFile.mimetype });
    
    // Save to history (type: stt)
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'stt', // Use 'stt' type instead of 'stt-translate'
          transcript: sttResult.transcript,
          language: sttResult.language_code,
          diarized_transcript: sttResult.diarized_transcript || undefined,
          date: new Date()
        }
      }
    });
    
    console.log('STT translate completed successfully');
    res.json(sttResult);
  } catch (error) {
    console.error('STT translate error:', error);
    res.status(500).json({ 
      message: 'Failed to transcribe and translate audio',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

router.post('/transcribe', authMiddleware, upload.single('audio'), async (req, res) => {
  try {
    console.log('STT transcribe request received');
    console.log('Request file:', req.file ? 'File present' : 'No file');
    console.log('Request files:', req.files ? Object.keys(req.files) : 'No files');
    console.log('Request body:', req.body);
    console.log('All request keys:', Object.keys(req));
    console.log('Environment check:', {
      SARVAM_API_KEY: process.env.SARVAM_API_KEY ? 'SET' : 'NOT SET',
      ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY ? 'SET' : 'NOT SET'
    });
    
    const { engine, language, languageType, with_timestamps, with_diarization, num_speakers, prompt } = req.body;
    
    if (!req.file) {
      console.log('No audio file found in request');
      return res.status(400).json({ message: 'No audio file provided' });
    }
    
    const audioFile = req.file;
    console.log('Audio file details:', {
      name: audioFile.originalname,
      size: audioFile.size,
      mimetype: audioFile.mimetype,
      bufferType: typeof audioFile.buffer,
      bufferLength: audioFile.buffer ? audioFile.buffer.length : 'N/A',
      tempFilePath: audioFile.path || 'N/A'
    });
    
    // Use the actual file data buffer or temp file path
    let audioBuffer;
    if (audioFile.buffer && audioFile.buffer.length > 0) {
      audioBuffer = audioFile.buffer;
      console.log('Using direct audio buffer, size:', audioBuffer.length);
    } else if (audioFile.path) {
      // Read from temp file if data buffer is empty
      const fs = require('fs');
      audioBuffer = fs.readFileSync(audioFile.path);
      console.log('Read from temp file, size:', audioBuffer.length);
    } else {
      console.error('No audio data or temp file available');
      return res.status(400).json({ message: 'Invalid audio file data' });
    }
    
    let sttResult;
    
    console.log('Processing with:', { engine, language, languageType, with_timestamps, with_diarization, num_speakers });
    
    if (languageType === 'IndianToEnglish') {
      // Use Sarvam STT Translate API for Indian language to English translation
      console.log('=== Processing Indian to English Translation ===');
      console.log('Using Sarvam STT Translate endpoint with Saaras model');
      
      sttResult = await sarvamSTTTranslate(audioBuffer, { 
        mimetype: audioFile.mimetype,
        prompt: prompt || 'Convert Indian language speech to English text',
        input_audio_codec: req.body.input_audio_codec
      });
      
      console.log('Indian to English translation completed');
      console.log('Detected source language:', sttResult.language_code);
      console.log('English translation preview:', sttResult.transcript.substring(0, 100) + '...');
    } else if (engine === 'sarvam') {
      // For Sarvam STT, if no language is provided and it's Indian type, default to 'unknown'
      const sarvamLanguage = language || (languageType === 'Indian' ? 'unknown' : 'hi-IN');
      console.log('Using Sarvam language code:', sarvamLanguage);
      sttResult = await sarvamSTT(audioBuffer, sarvamLanguage, { 
        mimetype: audioFile.mimetype,
        with_timestamps: with_timestamps === 'true',
        with_diarization: with_diarization === 'true',
        num_speakers: num_speakers ? parseInt(num_speakers) : undefined,
        prompt: prompt
      });
    } else if (engine === 'elevenlabs') {
      sttResult = { transcript: await elevenlabsSTT(audioBuffer, language, { mimetype: audioFile.mimetype }) };
    } else {
      return res.status(400).json({ message: 'Invalid engine specified' });
    }

    // Save to history (store transcript, language, and extra info if available)
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'stt', // Always use 'stt' type for all STT operations
          transcript: sttResult.transcript,
          language: sttResult.language_code || language,
          timestamps: sttResult.timestamps || undefined,
          diarized_transcript: sttResult.diarized_transcript || undefined,
          date: new Date()
        }
      }
    });

    console.log('STT transcription completed successfully');
    res.json(sttResult);
  } catch (error) {
    console.error('STT transcription error:', error);
    res.status(500).json({ 
      message: 'Failed to transcribe audio',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// POST /stt/transcribe-file: ElevenLabs STT with local file path (scribe_v1 model)
router.post('/transcribe-file', authMiddleware, async (req, res) => {
  try {
    const { filePath } = req.body;
    
    if (!filePath) {
      return res.status(400).json({ message: 'No file path provided' });
    }

    console.log(`Processing file: ${filePath}`);
    const transcribedText = await elevenlabsSTTWithScribe(filePath);
    
    // Save to history
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'stt',
          transcript: transcribedText,
          language: 'auto-detected',
          date: new Date()
        }
      }
    });

    res.json({ 
      transcript: transcribedText,
      model: 'scribe_v1',
      language: 'auto-detected'
    });
  } catch (error) {
    console.error('ElevenLabs file STT error:', error);
    res.status(500).json({ 
      message: 'Failed to transcribe audio file',
      error: error.message 
    });
  }
});

module.exports = router;