const express = require('express');
const authMiddleware = require('../middleware/auth');
const multer = require('multer');
const { isolateVoice } = require('../services/voiceIsolatorService');
const { saveAudioFile } = require('../services/audioStorageService');

// Configure multer for voice isolator (larger file limits)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB limit for voice isolation
  },
});

// Create a middleware that handles both file and text fields
const uploadVoiceIsolator = upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'filename', maxCount: 1 }
]);

const router = express.Router();

/**
 * Voice Isolator Endpoint
 * 
 * This endpoint accepts an audio/video file and returns the isolated voice audio.
 * The isolated audio is also saved to the user's audio storage.
 */
router.post('/isolate', authMiddleware, uploadVoiceIsolator, async (req, res) => {
  try {
    console.log('Voice isolator endpoint called');
    console.log('Environment check:', {
      ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY ? 'SET' : 'NOT SET'
    });
    
    // Check if file was uploaded
    if (!req.files || !req.files.audio || req.files.audio.length === 0) {
      console.log('No file found in request');
      return res.status(400).json({ 
        message: 'No audio file uploaded',
        error: 'Missing audio file in request'
      });
    }

    const audioFile = req.files.audio[0];
    console.log('File received:', {
      fieldName: 'audio',
      originalName: audioFile.originalname,
      mimeType: audioFile.mimetype,
      size: audioFile.size,
      bufferLength: audioFile.buffer?.length || 0
    });
    
    console.log('Received voice isolation request');
    console.log('File name:', audioFile.name);
    console.log('File size:', audioFile.size, 'bytes');
    console.log('MIME type:', audioFile.mimetype);
    
    // Debug: Log all properties of audioFile
    console.log('AudioFile properties:', Object.keys(audioFile));
    console.log('AudioFile full object:', JSON.stringify(audioFile, (key, value) => {
      // Don't stringify functions or circular references
      if (typeof value === 'function') return '[Function]';
      if (key === 'buffer' && value instanceof Buffer) return `[Buffer: ${value.length} bytes]`;
      return value;
    }, 2));

    // Validate file size (max 500MB)
    const maxSize = 500 * 1024 * 1024; // 500MB in bytes
    if (audioFile.size > maxSize) {
      return res.status(400).json({ 
        message: 'File too large',
        error: 'File size exceeds 500MB limit'
      });
    }

    // Validate file type - ElevenLabs supports specific formats
    const validTypes = [
      'audio/aac', 'audio/aiff', 'audio/ogg', 'audio/mpeg', 'audio/mp3', 'audio/opus', 
      'audio/wav', 'audio/flac', 'audio/mp4', 'audio/x-m4a',
      'video/mp4', 'video/avi', 'video/x-msvideo', 'video/x-matroska', 'video/quicktime', 
      'video/mov', 'video/x-ms-wmv', 'video/flv', 'video/webm', 'video/mpeg', 'video/3gpp'
    ];
    
    if (!validTypes.includes(audioFile.mimetype)) {
      return res.status(400).json({ 
        message: 'Invalid file type',
        error: `File type ${audioFile.mimetype} is not supported. Supported types: ${validTypes.join(', ')}`
      });
    }

    // Get custom filename from form data if provided
    // When using upload.fields(), text fields are in req.body
    const customFilename = req.body.filename;
    console.log('Custom filename provided:', customFilename);
    console.log('All form data fields:', Object.keys(req.body));

    // Call the voice isolation service
    console.log('Audio file details before sending to service:', {
      mimeType: audioFile.mimetype,
      fileName: audioFile.name,
      bufferSize: audioFile.buffer?.length || 0
    });
    
    // Handle file data - express-fileupload might store data in different places
    let fileBuffer;
    
    console.log('File data check:', {
      hasBuffer: !!audioFile.buffer,
      bufferLength: audioFile.buffer?.length || 0,
      hasData: !!audioFile.data,
      dataLength: audioFile.data?.length || 0,
      hasTempFile: !!audioFile.tempFilePath,
      tempFilePath: audioFile.tempFilePath
    });
    
    // First check if we have data in the buffer property
    if (audioFile.buffer && audioFile.buffer.length > 0) {
      fileBuffer = audioFile.buffer;
      console.log('Using buffer property, size:', fileBuffer.length);
    } 
    // Then check the data property
    else if (audioFile.data && audioFile.data.length > 0) {
      fileBuffer = audioFile.data;
      console.log('Using data property, size:', fileBuffer.length);
    }
    // Finally, if we have a temp file, read it
    else if (audioFile.tempFilePath) {
      console.log('Reading file from temp path:', audioFile.tempFilePath);
      const fs = require('fs');
      try {
        fileBuffer = fs.readFileSync(audioFile.tempFilePath);
        console.log('Successfully read temp file, buffer size:', fileBuffer.length);
      } catch (readError) {
        console.error('Failed to read temp file:', readError);
        return res.status(500).json({ 
          message: 'Failed to process uploaded file',
          error: 'Could not read uploaded file data'
        });
      }
    }
    
    // Check if we have a valid buffer
    if (!fileBuffer || fileBuffer.length === 0) {
      console.error('File buffer is empty or invalid');
      return res.status(400).json({ 
        message: 'Invalid file upload',
        error: 'File data is missing or empty'
      });
    }
    
    console.log('Final file buffer size:', fileBuffer.length);
    
    console.log('Calling isolateVoice service with file:', {
      mimeType: audioFile.mimetype,
      fileName: audioFile.name,
      bufferSize: fileBuffer.length
    });
    
    const isolatedAudioBuffer = await isolateVoice(
      fileBuffer, 
      audioFile.mimetype, 
      audioFile.name
    );
    
    console.log('Voice isolation service completed successfully');

    // Save the isolated audio to user's storage
    // Convert userId to string to avoid ObjectId issues
    const savedFile = await saveAudioFile(
      req.user._id.toString(),
      isolatedAudioBuffer,
      null, // voiceId (not applicable for isolated audio)
      customFilename || 'Isolated Voice', // uiName - use custom filename if provided
      'isolated', // language
      'Voice isolated from audio file' // text description (no text needed for voice isolator)
    );

    console.log('Voice isolation completed and saved successfully');
    
    // Return the isolated audio file
    // Handle undefined filename safely
    const safeFileName = customFilename || audioFile.originalname || audioFile.name || 'audio_file';
    const baseName = safeFileName.includes('.') ? safeFileName.split('.')[0] : safeFileName;
    
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="isolated_${baseName}.mp3"`
    });
    
    res.send(isolatedAudioBuffer);

  } catch (error) {
    console.error('Voice isolation error:', error);
    console.error('Error stack:', error.stack);
    
    // Send appropriate error response
    if (error.message.includes('ELEVENLABS_API_KEY')) {
      return res.status(500).json({ 
        message: 'Server configuration error',
        error: 'ElevenLabs API key not configured'
      });
    } else if (error.message.includes('File too large')) {
      return res.status(400).json({ 
        message: 'File too large',
        error: error.message
      });
    } else if (error.message.includes('Invalid file type')) {
      return res.status(400).json({ 
        message: 'Invalid file type',
        error: error.message
      });
    } else if (error.message.includes('File extension')) {
      return res.status(400).json({ 
        message: 'Invalid file extension',
        error: error.message
      });
    } else if (error.message.includes('API Error')) {
      // Extract the specific error from the API
      const match = error.message.match(/API Error \((\d+)\): (.*)/);
      const statusCode = match ? parseInt(match[1]) : 500;
      const errorMessage = match ? match[2] : error.message;
      
      // For 400 errors, it's usually a client issue
      if (statusCode === 400) {
        return res.status(400).json({ 
          message: 'Invalid request to voice isolation service',
          error: errorMessage
        });
      }
      
      return res.status(statusCode >= 500 ? 500 : statusCode).json({ 
        message: 'Voice isolation service error',
        error: errorMessage
      });
    }
    
    res.status(500).json({ 
      message: 'Failed to isolate voice',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;