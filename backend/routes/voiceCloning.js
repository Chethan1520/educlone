const express = require('express');
const authMiddleware = require('../middleware/auth');
const {
  cloneVoice,
  generateWithClonedVoice,
  getUserClonedVoices,
  renameClonedVoice,
  deleteClonedVoice,
  getApiKeyByIndex
} = require('../services/voiceCloningService');

const { getDefaultVoiceSettings, getVoiceSettings, editVoiceSettings } = require('../utils/voiceUtils');

const documentService = require('../services/documentService');
const User = require('../models/User');
const { fetchValidVoices } = require('../utils/voiceUtils'); // Add this import
const { saveAudioFile } = require('../services/audioStorageService'); // Add this import

const multer = require('multer');

// Multer configuration (match server.js limits)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

const router = express.Router();

// Accept multipart/form-data with field name 'audio'
router.post('/clone', authMiddleware, upload.single('audio'), async (req, res) => {
  try {
    console.log('Voice cloning request received');
    console.log('Request files:', req.files ? Object.keys(req.files) : (req.file ? '[multer:file]' : 'No files'));

    // Check for custom voice name parameter
    const customName = req.body.custom_name || req.query.custom_name || null;

    // Support both express-fileupload style (req.files.audio) and multer (req.file)
    let audioFile = null;
    if (req.file) {
      // multer single file
      audioFile = {
        name: req.file.originalname || req.file.fieldname || 'audio',
        size: req.file.size,
        mimetype: req.file.mimetype,
        data: req.file.buffer,
        dataType: 'buffer',
        dataLength: req.file.buffer ? req.file.buffer.length : 0,
        isBuffer: Buffer.isBuffer(req.file.buffer),
        encoding: req.file.encoding || null,
        truncated: false,
        tempFilePath: null
      };
    } else if (req.files && req.files.audio) {
      audioFile = req.files.audio;
    }

    if (!audioFile) {
      console.log('No audio file found in request');
      return res.status(400).json({ message: 'No audio file provided' });
    }
    console.log('Audio file details:', {
      name: audioFile.name,
      size: audioFile.size,
      mimetype: audioFile.mimetype,
      dataType: audioFile.dataType || typeof audioFile.data,
      dataLength: audioFile.dataLength || (audioFile.data ? audioFile.data.length : 'undefined'),
      isBuffer: audioFile.isBuffer !== undefined ? audioFile.isBuffer : Buffer.isBuffer(audioFile.data),
      encoding: audioFile.encoding,
      truncated: audioFile.truncated,
      tempFilePath: audioFile.tempFilePath
    });

    // Additional validation
    if (!audioFile.data) {
      console.log('No audio data found in file object');
      return res.status(400).json({ message: 'No audio data provided' });
    }

    if (Buffer.isBuffer(audioFile.data) && audioFile.data.length === 0) {
      console.log('Audio buffer is empty');
      // If the buffer is empty but we have a temp file, that's okay
      // The service will handle reading from the temp file
      if (!audioFile.tempFilePath) {
        return res.status(400).json({ message: 'Audio file is empty and no temp file available' });
      }
    }

    // Pass the full audioFile object so the service can access tempFilePath if needed
    const voiceId = await cloneVoice(audioFile, audioFile.name, req.user._id, customName);

    console.log('Voice cloning completed successfully, ID:', voiceId);
    res.json({
      voice_id: voiceId
    });
  } catch (error) {
    console.error('Voice cloning error:', error);

    // Log additional details for debugging
    if (req.file) {
      console.error('Audio file additional details:', {
        name: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        encoding: req.file.encoding || null
      });
    }

    // Determine appropriate HTTP status code based on error type
    let statusCode = 500;
    if (error.message.includes('Audio too short') ||
      error.message.includes('Invalid request') ||
      error.message.includes('No audio file') ||
      error.message.includes('validation failed') ||
      error.message.includes('conversion failed') ||
      error.message.includes('No audio data') ||
      error.message.includes('Audio file is empty')) {
      statusCode = 400;
    } else if (error.message.includes('Authentication failed') ||
      error.message.includes('Permission denied')) {
      statusCode = 401;
    } else if (error.message.includes('Rate limit exceeded')) {
      statusCode = 429;
    }

    res.status(statusCode).json({
      message: error.message || 'Failed to clone voice',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// File upload endpoint for document-based TTS with cloned voices
router.post('/generate-file', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    // Debug logging
    console.log('Voice cloning file upload request received');
    console.log('Request file:', req.file ? req.file.originalname : 'No file');
    console.log('Request body:', req.body);

    if (!req.file) {
      console.log('No file found in request');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { voiceId, language, playbackSpeed } = req.body;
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

    if (!voiceId || !language) {
      return res.status(400).json({ message: 'Missing required fields: voiceId and language are required' });
    }

    // Map playback speed to voice settings if provided
    let voice_settings = { stability: 0.7, similarity_boost: 0.8 };
    if (playbackSpeed) {
      // Adjust voice settings based on playback speed
      // This is a simplified mapping - you might want to adjust this logic
      const stability = Math.max(0, Math.min(1, 0.7 * (2 - playbackSpeed)));
      const similarity = Math.max(0, Math.min(1, 0.8 * (2 - playbackSpeed)));
      voice_settings = { stability, similarity_boost: similarity };
    }

    // Get the cloned voice to get UI name and API key index
    const user = await User.findById(req.user._id);
    const clonedVoice = user.clonedVoices.find(v => v.voiceId === voiceId);
    const uiName = clonedVoice ? clonedVoice.uiName : null;
    const apiKeyIndex = clonedVoice ? (clonedVoice.apiKeyIndex || 0) : 0;

    const audioBuffer = await generateWithClonedVoice({
      voice_id: voiceId,
      text,
      language,
      model: 'eleven_flash_v2_5',
      voice_settings,
      apiKeyIndex // Pass the correct key index
    });

    // Save to history with document info (do this early to avoid issues)
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'voice-cloning',
          text: text.substring(0, 500) + (text.length > 500 ? '...' : ''), // Save first 500 chars
          language,
          voice: voiceId.substring(0, 8),
          fileName: file.name,
          fileType: file.mimetype,
          date: new Date()
        }
      }
    });

    console.log('Speech generation completed successfully');

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="speech-${file.name.split('.')[0]}.mp3"`
    });

    // Debug information about the audioBuffer
    console.log('AudioBuffer type:', typeof audioBuffer);
    console.log('AudioBuffer has pipe:', audioBuffer && typeof audioBuffer.pipe);
    console.log('AudioBuffer constructor:', audioBuffer && audioBuffer.constructor && audioBuffer.constructor.name);
    console.log('AudioBuffer keys:', audioBuffer && Object.keys(audioBuffer));

    // Handle streaming response properly
    // Check if it's a web ReadableStream (from Fetch API) or Node.js Readable stream
    const isWebStream = audioBuffer && audioBuffer.constructor && audioBuffer.constructor.name === 'ReadableStream';
    const isNodeStream = audioBuffer && typeof audioBuffer.pipe === 'function';

    console.log('Is Web ReadableStream:', isWebStream);
    console.log('Is Node Readable:', isNodeStream);

    if (isWebStream) {
      console.log('Handling Web ReadableStream response');
      // It's a web ReadableStream, we need to both send it to the client and save it to a file
      // For web streams, we'll convert it to a Node.js stream for easier handling
      const { PassThrough } = require('stream');

      // Create PassThrough streams for splitting
      const passThrough1 = new PassThrough();
      const passThrough2 = new PassThrough();

      // Create a single PassThrough to receive data from the web stream
      const mainStream = new PassThrough();

      // Pipe to both destinations
      mainStream.pipe(passThrough1);
      mainStream.pipe(passThrough2);

      // Send one stream to the client
      passThrough1.pipe(res);

      // Save the other stream to a file
      saveAudioFile(
        req.user._id.toString(),
        passThrough2,
        voiceId,
        uiName,
        language,
        text.substring(0, 500) + (text.length > 500 ? '...' : '')
      ).catch(err => {
        console.error('File save failed:', err);
      });

      // Read from the web stream and write to our Node.js stream
      (async () => {
        try {
          const reader = audioBuffer.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              mainStream.end();
              break;
            }
            mainStream.write(value);
          }
        } catch (err) {
          mainStream.destroy(err);
          console.error('Web stream reading error:', err);
        }
      })();
    } else if (isNodeStream) {
      console.log('Handling Node.js ReadableStream response');
      // It's a Node.js ReadableStream, we need to both send it to the client and save it to a file
      // Create a PassThrough stream to split the data
      const { PassThrough } = require('stream');
      const passThrough1 = new PassThrough();
      const passThrough2 = new PassThrough();

      // Pipe the original stream to both passThrough streams
      audioBuffer.on('data', (chunk) => {
        passThrough1.write(chunk);
        passThrough2.write(chunk);
      });

      audioBuffer.on('end', () => {
        passThrough1.end();
        passThrough2.end();
      });

      audioBuffer.on('error', (err) => {
        passThrough1.destroy(err);
        passThrough2.destroy(err);
      });

      // Send one stream to the client
      passThrough1.pipe(res);

      // Save the other stream to a file
      saveAudioFile(
        req.user._id.toString(),
        passThrough2,
        voiceId,
        uiName,
        language,
        text.substring(0, 500) + (text.length > 500 ? '...' : '')
      ).catch(err => {
        console.error('File save failed:', err);
      });
    } else {
      console.log('Handling Buffer/string response');
      // It's a Buffer, send it normally and save to file
      res.send(audioBuffer);

      // Save to file
      try {
        await saveAudioFile(
          req.user._id.toString(),
          audioBuffer,
          voiceId,
          uiName,
          language,
          text.substring(0, 500) + (text.length > 500 ? '...' : '')
        );
      } catch (saveError) {
        console.error('File save failed:', saveError);
      }
    }
  } catch (error) {
    console.error('Voice cloning file processing error:', error);

    // Determine appropriate HTTP status code based on error type
    let statusCode = 500;
    if (error.message.includes('Missing required fields') ||
      error.message.includes('No file uploaded') ||
      error.message.includes('No readable text')) {
      statusCode = 400;
    } else if (error.message.includes('Authentication failed') ||
      error.message.includes('Permission denied')) {
      statusCode = 401;
    } else if (error.message.includes('Voice not found')) {
      statusCode = 404;
    } else if (error.message.includes('Rate limit exceeded')) {
      statusCode = 429;
    }

    res.status(statusCode).json({
      message: error.message || 'Failed to generate speech from document with cloned voice',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Updated generate endpoint to match requirements
router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const { voiceId, text, language, playbackSpeed } = req.body;

    if (!voiceId || !text || !language) {
      return res.status(400).json({ message: 'Missing required fields: voiceId, text, and language are required' });
    }

    // Log the request details for debugging
    console.log('TTS Generation Request:', {
      userId: req.user._id,
      voiceId: voiceId,
      textLength: text.length,
      language: language,
      playbackSpeed: playbackSpeed
    });

    // Get the cloned voice to get UI name and API key index
    const user = await User.findById(req.user._id);
    const clonedVoice = user.clonedVoices.find(v => v.voiceId === voiceId);
    const uiName = clonedVoice ? clonedVoice.uiName : null;
    const apiKeyIndex = clonedVoice ? (clonedVoice.apiKeyIndex || 0) : 0;

    // Map playback speed to voice settings if provided
    let voice_settings = { stability: 0.7, similarity_boost: 0.8 };
    if (playbackSpeed) {
      // Adjust voice settings based on playback speed
      // This is a simplified mapping - you might want to adjust this logic
      const stability = Math.max(0, Math.min(1, 0.7 * (2 - playbackSpeed)));
      const similarity = Math.max(0, Math.min(1, 0.8 * (2 - playbackSpeed)));
      voice_settings = { stability, similarity_boost: similarity };
    }

    const audioBuffer = await generateWithClonedVoice({
      voice_id: voiceId,
      text,
      language,
      model: 'eleven_flash_v2_5',
      voice_settings,
      apiKeyIndex // Pass the correct key index
    });

    // Get the cloned voice to get UI name
    // We already fetched this above, but for consistency with original code structure:
    // const user = await User.findById(req.user._id);
    // const clonedVoice = user.clonedVoices.find(v => v.voiceId === voiceId);
    // const uiName = clonedVoice ? clonedVoice.uiName : null;

    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': 'attachment; filename="cloned-voice-speech.mp3"'
    });

    // Debug information about the audioBuffer
    console.log('AudioBuffer type:', typeof audioBuffer);
    console.log('AudioBuffer has pipe:', audioBuffer && typeof audioBuffer.pipe);
    console.log('AudioBuffer constructor:', audioBuffer && audioBuffer.constructor && audioBuffer.constructor.name);
    console.log('AudioBuffer keys:', audioBuffer && Object.keys(audioBuffer));

    // Handle streaming response properly
    // Check if it's a web ReadableStream (from Fetch API) or Node.js Readable stream
    const isWebStream = audioBuffer && audioBuffer.constructor && audioBuffer.constructor.name === 'ReadableStream';
    const isNodeStream = audioBuffer && typeof audioBuffer.pipe === 'function';

    console.log('Is Web ReadableStream:', isWebStream);
    console.log('Is Node Readable:', isNodeStream);

    if (isWebStream) {
      console.log('Handling Web ReadableStream response');
      // It's a web ReadableStream, we need to both send it to the client and save it to a file
      // For web streams, we'll convert it to a Node.js stream for easier handling
      const { PassThrough } = require('stream');
      const nodeStream = require('stream/web').ReadableStream;

      // Create PassThrough streams for splitting
      const passThrough1 = new PassThrough();
      const passThrough2 = new PassThrough();

      // Create a single PassThrough to receive data from the web stream
      const mainStream = new PassThrough();

      // Pipe to both destinations
      mainStream.pipe(passThrough1);
      mainStream.pipe(passThrough2);

      // Send one stream to the client
      passThrough1.pipe(res);

      // Save the other stream to a file
      saveAudioFile(
        req.user._id.toString(),
        passThrough2,
        voiceId,
        uiName,
        language,
        text
      ).catch(err => {
        console.error('File save failed:', err);
      });

      // Read from the web stream and write to our Node.js stream
      (async () => {
        try {
          const reader = audioBuffer.getReader();
          while (true) {
            const { done, value } = await reader.read();
            if (done) {
              mainStream.end();
              break;
            }
            mainStream.write(value);
          }
        } catch (err) {
          mainStream.destroy(err);
          console.error('Web stream reading error:', err);
        }
      })();
    } else if (isNodeStream) {
      console.log('Handling Node.js ReadableStream response');
      // It's a Node.js ReadableStream, we need to both send it to the client and save it to a file
      // Create a PassThrough stream to split the data
      const { PassThrough } = require('stream');
      const passThrough1 = new PassThrough();
      const passThrough2 = new PassThrough();

      // Pipe the original stream to both passThrough streams
      audioBuffer.on('data', (chunk) => {
        passThrough1.write(chunk);
        passThrough2.write(chunk);
      });

      audioBuffer.on('end', () => {
        passThrough1.end();
        passThrough2.end();
      });

      audioBuffer.on('error', (err) => {
        passThrough1.destroy(err);
        passThrough2.destroy(err);
      });

      // Send one stream to the client
      passThrough1.pipe(res);

      // Save the other stream to a file
      saveAudioFile(
        req.user._id.toString(),
        passThrough2,
        voiceId,
        uiName,
        language,
        text
      ).catch(err => {
        console.error('File save failed:', err);
      });
    } else {
      console.log('Handling Buffer/string response');
      // It's a Buffer, send it normally and save to file
      res.send(audioBuffer);

      // Save to file
      try {
        await saveAudioFile(
          req.user._id.toString(),
          audioBuffer,
          voiceId,
          uiName,
          language,
          text
        );
      } catch (saveError) {
        console.error('File save failed:', saveError);
      }
    }

    // Save to history (after sending response to avoid delaying the response)
    setImmediate(async () => {
      try {
        await User.findByIdAndUpdate(req.user._id, {
          $push: {
            history: {
              type: 'voice-cloning',
              text,
              language,
              voice: voiceId.substring(0, 8),
              date: new Date()
            }
          }
        });
      } catch (error) {
        console.error('Failed to save to history:', error);
      }
    });
  } catch (error) {
    console.error('Cloned voice generation error:', error);
    // Log additional details for debugging
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);

    // If it's an ElevenLabs API error, log the response
    if (error.response) {
      console.error('API Error Response:', {
        status: error.response.status,
        statusText: error.response.statusText,
        headers: error.response.headers
      });
    }

    // If the service attached a numeric status, use it (service sets e.status)
    const explicitStatus = error.status || error.statusCode || (error.rawResponse && error.rawResponse.status);

    // Build a provider-friendly message when available
    let providerMessage = null;
    if (error.body && error.body.detail && error.body.detail.message) {
      providerMessage = error.body.detail.message;
    }

    // Determine appropriate HTTP status code based on error type or explicit status
    let statusCode = explicitStatus || 500;

    // Fallback heuristics when no explicit status is present
    if (!explicitStatus) {
      if (error.message.includes('Missing required fields')) {
        statusCode = 400;
      } else if (error.message.includes('Authentication failed') ||
        error.message.includes('Permission denied')) {
        statusCode = 401;
      } else if (error.message.includes('Voice not found')) {
        statusCode = 404;
      } else if (error.message.includes('Rate limit exceeded')) {
        statusCode = 429;
      } else {
        statusCode = 500;
      }
    }

    // Prefer the provider message when available for clarity
    const responseMessage = providerMessage || error.message || 'Failed to generate speech with cloned voice';

    res.status(statusCode).json({
      message: responseMessage,
      error: process.env.NODE_ENV === 'development' ? (error.message || error.body || error) : 'Internal server error'
    });
  }
});

// GET /api/voice-cloning/list → return all voices for the logged-in user
router.get('/list', authMiddleware, async (req, res) => {
  try {
    const voices = await getUserClonedVoices(req.user._id);

    // Format the response to match the required structure
    const formattedVoices = voices.map(voice => ({
      userId: req.user._id,
      voiceId: voice.voiceId,
      originalName: voice.originalName || voice.name,
      uiName: voice.uiName,
      createdAt: voice.dateCreated || voice.cloningDate
    }));

    res.json(formattedVoices);
  } catch (error) {
    console.error('Error fetching cloned voices:', error);
    res.status(500).json({
      message: 'Failed to fetch cloned voices',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Add a new endpoint to get all available voices (premade + cloned)
router.get('/voices', authMiddleware, async (req, res) => {
  try {
    // Get premade voices using our direct API approach
    const premadeVoices = await fetchValidVoices(process.env.ELEVENLABS_API_KEY);

    // Get user's cloned voices
    const clonedVoices = await getUserClonedVoices(req.user._id);

    // Combine both voice lists
    const allVoices = [
      // Format premade voices
      ...premadeVoices.map(voice => ({
        voiceId: voice.voice_id,
        name: voice.name,
        category: voice.category || 'premade',
        description: voice.description,
        isCloned: false
      })),
      // Format cloned voices
      ...clonedVoices.map(voice => ({
        voiceId: voice.voiceId,
        name: voice.uiName || voice.originalName,
        category: 'cloned',
        description: 'Your cloned voice',
        isCloned: true,
        createdAt: voice.cloningDate
      }))
    ];

    res.json(allVoices);
  } catch (error) {
    console.error('Error fetching all voices:', error);
    res.status(500).json({
      message: 'Failed to fetch voices',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// PUT /api/voice-cloning/rename/:voiceId → update uiName only
router.put('/rename/:voiceId', authMiddleware, async (req, res) => {
  try {
    const { voiceId } = req.params;
    const { uiName } = req.body;

    if (!uiName) {
      return res.status(400).json({ message: 'UI name is required' });
    }

    const updatedVoice = await renameClonedVoice(req.user._id, voiceId, uiName);

    // Format the response to match the required structure
    const formattedVoice = {
      userId: req.user._id,
      voiceId: updatedVoice.voiceId,
      originalName: updatedVoice.originalName || updatedVoice.name,
      uiName: updatedVoice.uiName,
      createdAt: updatedVoice.dateCreated || updatedVoice.cloningDate
    };

    res.json(formattedVoice);
  } catch (error) {
    console.error('Error renaming cloned voice:', error);

    // Determine appropriate HTTP status code based on error type
    let statusCode = 500;
    if (error.message.includes('UI name is required')) {
      statusCode = 400;
    } else if (error.message.includes('User not found')) {
      statusCode = 401;
    } else if (error.message.includes('Voice not found')) {
      statusCode = 404;
    }

    res.status(statusCode).json({
      message: error.message || 'Failed to rename cloned voice',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// DELETE /api/voice-cloning/delete/:voiceId → delete a cloned voice
router.delete('/delete/:voiceId', authMiddleware, async (req, res) => {
  try {
    const { voiceId } = req.params;

    const result = await deleteClonedVoice(req.user._id, voiceId);

    res.json(result);
  } catch (error) {
    console.error('Error deleting cloned voice:', error);

    // Determine appropriate HTTP status code based on error type
    let statusCode = 500;
    if (error.message.includes('User not found')) {
      statusCode = 401;
    } else if (error.message.includes('Voice not found')) {
      statusCode = 404;
    }

    res.status(statusCode).json({
      message: error.message || 'Failed to delete cloned voice',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// GET /api/voice-cloning/default-settings → get default voice settings
router.get('/default-settings', authMiddleware, async (req, res) => {
  try {
    const settings = await getDefaultVoiceSettings(process.env.ELEVENLABS_API_KEY);
    res.json(settings);
  } catch (error) {
    console.error('Error fetching default voice settings:', error);
    res.status(500).json({
      message: 'Failed to fetch default voice settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// GET /api/voice-cloning/settings/:voiceId → get voice settings for a specific voice
router.get('/settings/:voiceId', authMiddleware, async (req, res) => {
  try {
    const { voiceId } = req.params;

    // Get the cloned voice to find which API key index to use
    const user = await User.findById(req.user._id);
    const clonedVoice = user.clonedVoices.find(v => v.voiceId === voiceId);

    // Default to index 0 if voice not found (might be premade) or no index stored
    const apiKeyIndex = clonedVoice ? (clonedVoice.apiKeyIndex || 0) : 0;
    const apiKey = getApiKeyByIndex(apiKeyIndex);

    const settings = await getVoiceSettings(voiceId, apiKey);
    res.json(settings);
  } catch (error) {
    console.error('Error fetching voice settings:', error);

    if (error.message.includes('Failed to fetch voice settings')) {
      return res.status(404).json({
        message: 'Voice not found',
        error: 'The specified voice ID does not exist'
      });
    }

    res.status(500).json({
      message: 'Failed to fetch voice settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// POST /api/voice-cloning/settings/:voiceId → edit voice settings for a specific voice
router.post('/settings/:voiceId', authMiddleware, async (req, res) => {
  try {
    const { voiceId } = req.params;
    const settings = req.body;

    // Validate that settings object is provided
    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({
        message: 'Invalid settings object provided',
        error: 'Settings must be a valid JSON object'
      });
    }

    // Get the cloned voice to find which API key index to use
    const user = await User.findById(req.user._id);
    const clonedVoice = user.clonedVoices.find(v => v.voiceId === voiceId);

    // Default to index 0 if voice not found (might be premade) or no index stored
    const apiKeyIndex = clonedVoice ? (clonedVoice.apiKeyIndex || 0) : 0;
    const apiKey = getApiKeyByIndex(apiKeyIndex);

    const result = await editVoiceSettings(voiceId, settings, apiKey);
    res.json(result);
  } catch (error) {
    console.error('Error editing voice settings:', error);

    if (error.message.includes('Failed to edit voice settings')) {
      return res.status(404).json({
        message: 'Voice not found',
        error: 'The specified voice ID does not exist'
      });
    }

    res.status(500).json({
      message: 'Failed to edit voice settings',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;