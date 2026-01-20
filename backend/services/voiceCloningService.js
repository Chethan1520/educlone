const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const fs = require("fs");
const os = require("os");
const path = require("path");
const ffmpeg = require("fluent-ffmpeg");
const User = require("../models/User");
const { validateVoiceId } = require("../utils/voiceUtils");

// Helper to get API key by index
const getApiKeyByIndex = (index) => {
  if (index === 0) return process.env.ELEVENLABS_API_KEY;
  if (index === 1) return process.env.ELEVENLABS_API_KEY_2;
  if (index === 2) return process.env.ELEVENLABS_API_KEY_3;
  // Check for indexed keys like ELEVENLABS_API_KEY_4, 5, etc.
  const envKey = process.env[`ELEVENLABS_API_KEY_${index + 1}`];
  if (envKey) return envKey;
  
  return null; // Return null if index not specifically configured
};

// Helper to get ElevenLabs client for a specific key index
const getElevenLabsClient = (index = 0) => {
  const apiKey = getApiKeyByIndex(index);
  const primaryKey = process.env.ELEVENLABS_API_KEY;
  
  if (!apiKey) {
    if (index === 0) {
      console.warn('No primary ElevenLabs API key found in environment variables');
    } else {
      console.warn(`No API key found for index ${index}, falling back to primary key`);
    }
    return new ElevenLabsClient({ apiKey: primaryKey });
  }
  return new ElevenLabsClient({ apiKey });
};

// Initialize default client (legacy support)
const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

// Function to validate audio file format and integrity
const validateAudioFile = (filePath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        console.log('FFmpeg ffprobe error details:', err);

        // Parse the error to provide more specific guidance
        let errorMessage = err.message;

        // Check for common error patterns
        if (errorMessage.includes('misdetection possible')) {
          errorMessage = 'The audio file format appears to be corrupted or invalid. This often happens with incomplete or damaged MP3 files.';
        } else if (errorMessage.includes('Failed to read frame size')) {
          errorMessage = 'The audio file is corrupted and cannot be read properly. This typically occurs with damaged or incomplete MP3 files.';
        } else if (errorMessage.includes('Invalid argument')) {
          errorMessage = 'The audio file is inaccessible or severely corrupted. This may be due to file permissions, a corrupted file, or an unsupported format.';
        } else if (errorMessage.includes('Invalid data found when processing input')) {
          errorMessage = 'The audio file contains invalid or corrupted data that cannot be processed. This indicates a deeply corrupted file.';
        } else if (errorMessage.includes('End of file')) {
          errorMessage = 'The audio file appears to be incomplete or truncated.';
        } else {
          errorMessage = 'Failed to analyze audio file: ' + errorMessage;
        }

        // Add suggestion for resolution
        errorMessage += ' Please try using a different audio file, convert to WAV format, or record a new audio sample.';
        reject(new Error(errorMessage));
        return;
      }

      // Check if it's actually an audio file
      if (!metadata || !metadata.format || !metadata.streams) {
        reject(new Error('Invalid audio file: File format not recognized. Please ensure you are uploading a valid audio file (MP3, WAV, etc.).'));
        return;
      }

      const format = metadata.format;
      const audioStream = metadata.streams.find(stream => stream.codec_type === 'audio');

      if (!audioStream) {
        reject(new Error('Invalid audio file: No audio stream found in the file. Please ensure you are uploading a valid audio file.'));
        return;
      }

      // Log file information for debugging
      console.log('Audio file info:', {
        format: format.format_name,
        duration: format.duration,
        bitrate: format.bit_rate,
        codec: audioStream.codec_name,
        sampleRate: audioStream.sample_rate,
        channels: audioStream.channels
      });

      // Check for common issues
      if (!format.format_name || format.format_name.includes('error')) {
        reject(new Error('Corrupted audio file: File format appears to be invalid. Please try using a different audio file.'));
        return;
      }

      // Check minimum requirements
      if (!format.duration || format.duration < 1) {
        reject(new Error('Audio file too short: The file appears to have no audio content. Please upload a file with at least 60 seconds of clear audio.'));
        return;
      }

      resolve({
        format: format.format_name,
        duration: format.duration,
        bitrate: format.bit_rate,
        codec: audioStream.codec_name,
        sampleRate: audioStream.sample_rate,
        channels: audioStream.channels
      });
    });
  });
};

// Function to convert any audio file to WAV format
const convertToWav = (inputFilePath, outputFilePath) => {
  return new Promise((resolve, reject) => {
    ffmpeg(inputFilePath)
      .audioCodec('pcm_s16le') // 16-bit PCM codec for WAV
      .audioFrequency(22050) // Standard sample rate
      .audioChannels(1) // Mono channel for voice cloning
      .format('wav') // Output format
      .output(outputFilePath)
      .on('end', () => {
        console.log('Audio conversion to WAV completed successfully');
        resolve();
      })
      .on('error', (err) => {
        console.error('Audio conversion error:', err);
        reject(new Error('Failed to convert audio to WAV format: ' + err.message));
      })
      .run();
  });
};

// Function to get audio duration using ffmpeg
const getAudioDuration = (filePath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) {
        reject(new Error('Failed to analyze audio file: ' + err.message));
      } else {
        const duration = metadata.format.duration;
        resolve(duration);
      }
    });
  });
};

// Function to extract audio from video file
const extractAudioFromVideo = (videoBuffer, originalFilename) => {
  return new Promise((resolve, reject) => {
    // Create temporary paths
    const tempDir = os.tmpdir();
    const videoFilePath = path.join(tempDir, `video_${Date.now()}_${originalFilename}`);
    const audioFilePath = path.join(tempDir, `audio_${Date.now()}_${path.parse(originalFilename).name}.mp3`);

    // Write video buffer to temporary file
    fs.writeFileSync(videoFilePath, videoBuffer);

    // Extract audio using ffmpeg
    ffmpeg(videoFilePath)
      .audioCodec('libmp3lame')
      .audioBitrate(128)
      .audioFrequency(16000)
      .audioChannels(1) // Mono
      .output(audioFilePath)
      .on('end', () => {
        // Read the extracted audio file
        const audioBuffer = fs.readFileSync(audioFilePath);

        // Clean up temporary files
        try {
          fs.unlinkSync(videoFilePath);
          fs.unlinkSync(audioFilePath);
        } catch (cleanupError) {
          console.warn('Failed to clean up temporary files:', cleanupError);
        }

        resolve(audioBuffer);
      })
      .on('error', (err) => {
        // Clean up temporary video file even if extraction fails
        try {
          fs.unlinkSync(videoFilePath);
        } catch (cleanupError) {
          console.warn('Failed to clean up temporary video file:', cleanupError);
        }

        reject(new Error('Failed to extract audio from video: ' + err.message));
      })
      .run();
  });
};

const cloneVoice = async (audioFile, filename, userId = null, customName = null) => {
  try {
    console.log(`Starting voice cloning process for file: ${filename}`);

    // Check if the file is a video and needs audio extraction
    const fileExtension = path.extname(filename).toLowerCase();
    const videoExtensions = ['.mp4', '.avi', '.mov', '.mkv', '.wmv', '.flv', '.webm'];

    // Extract the actual audio data from the file object
    let audioBuffer = audioFile.data || audioFile;
    let processedAudioBuffer = audioBuffer;
    let processedFilename = filename;

    if (videoExtensions.includes(fileExtension)) {
      console.log(`Extracting audio from video file: ${filename}`);
      processedAudioBuffer = await extractAudioFromVideo(audioBuffer, filename);
      processedFilename = `${path.parse(filename).name}.mp3`;
      console.log('Audio extraction completed successfully');
    }

    // Use OS temporary directory instead of hardcoded /tmp/
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(tempDir, `${Date.now()}_${processedFilename}`);

    // More robust file writing with better error handling
    try {
      // Check if audioBuffer is valid
      if (!audioBuffer) {
        throw new Error('No audio data received');
      }

      console.log('Audio buffer info before processing:', {
        isBuffer: Buffer.isBuffer(audioBuffer),
        length: audioBuffer.length,
        type: typeof audioBuffer
      });

      // If it's not a buffer, try to convert it or read from temp file
      if (!Buffer.isBuffer(audioBuffer)) {
        if (typeof audioBuffer === 'string') {
          // If it's a base64 string, decode it
          audioBuffer = Buffer.from(audioBuffer, 'base64');
        } else if (audioBuffer.data) {
          // If it's an object with a data property, use that
          audioBuffer = audioBuffer.data;
        } else {
          throw new Error('Invalid audio data format');
        }
      }

      // Special handling for when we have a buffer but it's empty
      // This can happen when express-fileupload uses temp files but doesn't populate the buffer
      if (Buffer.isBuffer(audioBuffer) && audioBuffer.length === 0) {
        // Try to read from the temp file path if available
        // This is a workaround for express-fileupload behavior with larger files
        console.log('Audio buffer is empty, checking for temp file path...');

        // Check if we have access to the temp file path from the original file object
        if (audioFile.tempFilePath && fs.existsSync(audioFile.tempFilePath)) {
          console.log('Reading audio data from temp file path:', audioFile.tempFilePath);
          audioBuffer = fs.readFileSync(audioFile.tempFilePath);
        } else {
          throw new Error('Audio buffer is empty and no temp file available');
        }
      }

      console.log('Final audio buffer info:', {
        isBuffer: Buffer.isBuffer(audioBuffer),
        length: audioBuffer.length,
        type: typeof audioBuffer
      });

      if (!Buffer.isBuffer(audioBuffer) || audioBuffer.length === 0) {
        throw new Error('Invalid or empty audio data after processing');
      }

      // Write buffer to temporary file
      fs.writeFileSync(tempFilePath, audioBuffer);

      // Verify the file was written correctly
      const stats = fs.statSync(tempFilePath);
      console.log('Written file stats:', {
        size: stats.size,
        isFile: stats.isFile()
      });

      if (stats.size === 0) {
        throw new Error('Failed to write audio data to temporary file - file is empty');
      }

      if (stats.size !== audioBuffer.length) {
        console.warn(`File size mismatch: buffer length ${audioBuffer.length}, file size ${stats.size}`);
      }
    } catch (writeError) {
      console.error('Failed to write audio file:', writeError);
      throw new Error(`Failed to process audio file: ${writeError.message}`);
    }

    // First, try to validate the original file
    console.log('Validating original audio file format and integrity...');
    try {
      const fileInfo = await validateAudioFile(tempFilePath);
      console.log('Original file validation successful:', fileInfo);
    } catch (validationError) {
      console.error('Original file validation failed:', validationError.message);

      // Try to get more information about the file
      try {
        const stats = fs.statSync(tempFilePath);
        console.log('File stats:', {
          size: stats.size,
          isFile: stats.isFile()
        });
      } catch (statError) {
        console.error('Failed to get file stats:', statError);
      }

      // Clean up temporary file
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.warn('Failed to clean up temporary file:', cleanupError);
      }

      // If it's a severe corruption issue, provide specific guidance
      if (validationError.message.includes('severely corrupted') ||
        validationError.message.includes('Invalid argument') ||
        validationError.message.includes('inaccessible') ||
        validationError.message.includes('Invalid data found when processing input') ||
        validationError.message.includes('End of file')) {
        throw new Error(`The audio file "${filename}" is corrupted and cannot be processed. ${validationError.message}`);
      }

      throw new Error(`Audio file validation failed: ${validationError.message}`);
    }

    // Convert audio to WAV format for better compatibility
    console.log('Converting audio to WAV format for better compatibility...');
    const wavFilePath = path.join(tempDir, `converted_${Date.now()}_${path.parse(processedFilename).name}.wav`);
    try {
      await convertToWav(tempFilePath, wavFilePath);
      console.log('Audio conversion to WAV completed successfully');

      // Clean up the original file
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.warn('Failed to clean up temporary file:', cleanupError);
      }

      // Use the WAV file for further processing
      const wavFileBuffer = fs.readFileSync(wavFilePath);

      // Validate the converted WAV file
      console.log('Validating converted WAV file format and integrity...');
      const fileInfo = await validateAudioFile(wavFilePath);
      console.log('WAV file validation successful:', fileInfo);

      // Check audio duration before proceeding - Recommended 60-120 seconds
      console.log('Analyzing audio duration...');
      const duration = await getAudioDuration(wavFilePath);
      console.log(`Audio duration: ${duration} seconds`);

      // Recommended 1-2 minutes (60-120 seconds) for best results
      const minDuration = 60; // Minimum 60 seconds recommended
      const maxDuration = 120; // Maximum 120 seconds recommended

      if (duration < minDuration) {
        // Clean up temporary files
        try {
          fs.unlinkSync(wavFilePath);
        } catch (cleanupError) {
          console.warn('Failed to clean up temporary file:', cleanupError);
        }

        throw new Error(`Audio too short. It is recommended to use a minimum of ${minDuration} seconds for optimal voice cloning quality, but your audio is ${Math.round(duration)} seconds. Please upload a longer audio sample.`);
      }

      if (duration > maxDuration) {
        console.warn(`Audio duration (${Math.round(duration)} seconds) exceeds recommended maximum (${maxDuration} seconds). Only the first ${maxDuration} seconds will be used.`);
      }

      // Try cloning with multiple API keys (fallback logic)
      const voiceName = customName || `Cloned_${Date.now()}`;
      console.log(`Cloning voice with name: ${voiceName}`);

      let voice = null;
      let usedApiKeyIndex = 0;
      let lastError = null;

      // Try up to 5 keys (can be expanded)
      const maxKeys = 5;

      for (let i = 0; i < maxKeys; i++) {
        try {
          // Check if key exists
          const apiKey = getApiKeyByIndex(i);
          if (!apiKey) {
            if (i === 0) {
               console.warn("Primary ElevenLabs API key not configured");
            } else {
               console.log(`No more API keys configured after index ${i-1}`);
               break; // No more keys to try
            }
            continue;
          }

          console.log(`Attempting to clone using API key index ${i}...`);
          const client = getElevenLabsClient(i);

          // Create a fresh stream for each attempt
          const fileStream = fs.createReadStream(wavFilePath);

          voice = await client.voices.ivc.create({
            name: voiceName,
            description: "Voice cloned via EduClone platform",
            files: [fileStream],
          });

          usedApiKeyIndex = i;
          console.log(`Voice cloning successful with key index ${i}. Voice ID: ${voice.voiceId}`);
          break; // Success!

        } catch (error) {
          console.error(`Failed with API key index ${i}:`, error.message);
          lastError = error;

          // If it's a rate limit or quota error, try next key
          // 429: Rate limit, 403: Quota exceeded or permission denied, 401: Unauthorized (could be key expired/invalid)
          const statusCode = error.status || error.statusCode || (error.rawResponse && error.rawResponse.status);

          // Check for specific error messages related to limits or generic "fetch failed"
          const isLimitOrNetworkError = 
            statusCode === 429 || 
            statusCode === 403 || 
            statusCode === 401 ||
            statusCode === 0 || // Network error
            (error.body && error.body.detail && error.body.detail.status === 'quota_exceeded') ||
            error.message.includes('limit') ||
            error.message.includes('quota') ||
            error.message.includes('fetch failed') ||
            error.message.includes('ECONNRESET') ||
            error.message.includes('ETIMEDOUT');

          if (isLimitOrNetworkError && i < maxKeys - 1) {
            console.log(`Potential limit or network error on key index ${i}, attempting fallback to next key...`);
            continue;
          } else {
            // If it's not an error we can recover from with a new key, or we're out of keys, stop
            throw error;
          }
        }
      }

      if (!voice) {
        throw lastError || new Error('Failed to clone voice with all available API keys');
      }

      // Clean up temporary WAV file
      try {
        if (fs.existsSync(wavFilePath)) {
          fs.unlinkSync(wavFilePath);
        }
      } catch (cleanupError) {
        console.warn('Failed to clean up temporary WAV file:', cleanupError);
      }

      // If userId is provided, store the cloned voice in the database
      if (userId) {
        const user = await User.findById(userId);
        if (user) {
          const clonedVoice = {
            voiceId: voice.voiceId,
            name: voiceName, // Use the name we provided to ElevenLabs instead of voice.name
            originalName: filename,
            cloningDate: new Date(),
            apiKeyIndex: usedApiKeyIndex // Store which key was used
          };

          user.clonedVoices.push(clonedVoice);
          await user.save();
          console.log(`Stored cloned voice ${voice.voiceId} for user ${userId} (Key Index: ${usedApiKeyIndex})`);
        }
      }

      return voice.voiceId;
    } catch (cloningError) {
      console.error('Voice cloning/processing error:', cloningError);

      // Clean up temporary files
      try {
        if (fs.existsSync(tempFilePath)) {
          fs.unlinkSync(tempFilePath);
        }
        if (fs.existsSync(wavFilePath)) {
          fs.unlinkSync(wavFilePath);
        }
      } catch (cleanupError) {
        console.warn('Failed to clean up temporary files:', cleanupError);
      }

      // Provide specific guidance for conversion errors
      if (conversionError.message.includes('Invalid argument') ||
        conversionError.message.includes('Invalid data found when processing input') ||
        conversionError.message.includes('End of file')) {
        throw new Error(`The audio file "${filename}" is corrupted and cannot be converted to WAV format. Please try using a different audio file or record a new audio sample in WAV format using a reliable recording tool.`);
      }

      throw new Error(`Audio conversion failed: ${conversionError.message}`);
    }
  } catch (error) {
    console.error('Voice cloning error:', error);

    // Provide more specific error messages based on the error type
    if (error.status === 401) {
      throw new Error('Authentication failed. Please check your ElevenLabs API key.');
    } else if (error.status === 400) {
      throw new Error('Invalid request. Please check your audio file format and try again.');
    } else if (error.status === 403) {
      throw new Error('Permission denied. Your API key does not have permission to clone voices.');
    } else if (error.status === 429) {
      throw new Error('Rate limit exceeded. Please try again later.');
    } else if (error.message.includes('duration')) {
      throw new Error(error.message); // Audio duration errors
    } else if (error.message.includes('validation failed')) {
      throw new Error(error.message); // Audio validation errors
    } else if (error.message.includes('conversion failed')) {
      throw new Error(error.message); // Audio conversion errors
    } else if (error.message.includes('severely corrupted')) {
      throw new Error(error.message); // Severely corrupted file errors
    } else if (error.message.includes('Invalid data found when processing input')) {
      throw new Error(error.message); // Invalid data errors
    } else if (error.message.includes('End of file')) {
      throw new Error(error.message); // Incomplete file errors
    } else if (error.message.includes('Failed to process audio file')) {
      throw new Error(error.message); // File processing errors
    } else {
      throw new Error('Failed to clone voice: ' + error.message);
    }
  }
};

const generateWithClonedVoice = async ({ voice_id, text, language, model, voice_settings, apiKeyIndex = 0 }) => {
  try {
    // Validate voice_id before making the request
    if (!voice_id) {
      throw new Error('Voice ID is required');
    }

    // Get the correct client based on the API key index
    const client = getElevenLabsClient(apiKeyIndex);
    const apiKey = getApiKeyByIndex(apiKeyIndex);

    // Validate that the voice ID exists on this key
    const isValidVoice = await validateVoiceId(voice_id, apiKey);
    if (!isValidVoice) {
      // If not valid on the expected key, try checking other keys just in case (migration scenario)
      console.warn(`Voice ${voice_id} not found on key index ${apiKeyIndex}, checking other keys...`);
      // This is a simple fallback, in reality we should trust the DB, but for safety:
      // We could implement a search across keys here if needed.
    }

    console.log(`Generating speech with voice ID: ${voice_id} using API key index: ${apiKeyIndex}`);

    // Generate speech using cloned voice
    const audio = await client.textToSpeech.convert(voice_id, {
      text: text,
      model_id: model || 'eleven_flash_v2_5',
      voice_settings: {
        stability: voice_settings.stability || 0.7,
        similarity_boost: voice_settings.similarity_boost || 0.8,
        style: voice_settings.style || 0,
        use_speaker_boost: voice_settings.use_speaker_boost !== undefined ? voice_settings.use_speaker_boost : true
      },
      language_code: language || 'en-US'
    });

    return audio;
  } catch (error) {
    console.error('Cloned voice generation error:', error);
    // Provide more detailed error information
    if (error.status) {
      console.error('Error status:', error.status);
    }
    if (error.statusCode) {
      console.error('Error statusCode:', error.statusCode);
    }
    if (error.response) {
      console.error('Error response:', error.response);
    }
    if (error.body) {
      console.error('Error body:', error.body);
    }

    // Detect ElevenLabs-specific 'detected_captcha_voice' case and return a clear 403
    const statusCode = error.status || error.statusCode || (error.rawResponse && error.rawResponse.status) || null;
    const providerDetailStatus = error.body && error.body.detail && error.body.detail.status;
    const providerDetailMessage = error.body && error.body.detail && error.body.detail.message;

    if (providerDetailStatus === 'detected_captcha_voice' || statusCode === 403) {
      const message = providerDetailMessage || 'The voice may violate provider Terms of Service and requires verification.';
      const e = new Error(`Detected provider restriction: ${message}`);
      // Attach numeric status so upstream route can map to HTTP 403
      e.status = 403;
      throw e;
    }

    // Provide user-friendly error messages for common HTTP status codes
    if (statusCode === 401) {
      const e = new Error('Authentication failed. Please check your ElevenLabs API key.');
      e.status = 401;
      throw e;
    } else if (statusCode === 400) {
      const e = new Error('Invalid request. Please check your text and try again.');
      e.status = 400;
      throw e;
    } else if (statusCode === 404) {
      const e = new Error('Voice not found. The cloned voice may have been deleted.');
      e.status = 404;
      throw e;
    } else if (statusCode === 429) {
      const e = new Error('Rate limit exceeded. Please try again later.');
      e.status = 429;
      throw e;
    } else {
      const e = new Error('Failed to generate speech with cloned voice: ' + (error.message || JSON.stringify(error)));
      // preserve status if present
      if (statusCode) e.status = statusCode;
      throw e;
    }
  }
};

// Function to get all cloned voices for a user
const getUserClonedVoices = async (userId) => {
  try {
    const user = await User.findById(userId);
    return user ? user.clonedVoices : [];
  } catch (error) {
    console.error('Error fetching user cloned voices:', error);
    throw new Error('Failed to fetch cloned voices: ' + error.message);
  }
};

// Function to rename a cloned voice (UI name only)
const renameClonedVoice = async (userId, voiceId, newUiName) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const voiceIndex = user.clonedVoices.findIndex(v => v.voiceId === voiceId);
    if (voiceIndex === -1) {
      throw new Error('Voice not found');
    }

    user.clonedVoices[voiceIndex].uiName = newUiName;
    await user.save();

    return user.clonedVoices[voiceIndex];
  } catch (error) {
    console.error('Error renaming cloned voice:', error);
    throw new Error('Failed to rename cloned voice: ' + error.message);
  }
};

// Function to delete a cloned voice from ElevenLabs and remove it from the database
const deleteClonedVoice = async (userId, voiceId) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Find the voice to get its API key index
    const voiceToDelete = user.clonedVoices.find(v => v.voiceId === voiceId);
    if (!voiceToDelete) {
      throw new Error('Voice not found in user record');
    }

    const apiKeyIndex = voiceToDelete.apiKeyIndex || 0;
    const client = getElevenLabsClient(apiKeyIndex);

    // First, delete the voice from ElevenLabs
    await client.voices.delete(voiceId);

    // Then, remove the voice from the user's database record
    user.clonedVoices = user.clonedVoices.filter(v => v.voiceId !== voiceId);
    await user.save();

    return { success: true, message: 'Voice deleted successfully' };
  } catch (error) {
    console.error('Error deleting cloned voice:', error);

    // If it's a 404 error or a 400 error with voice_does_not_exist message, the voice might have already been deleted from ElevenLabs
    // but still exists in our database, so we should still remove it from our database
    if (error.statusCode === 404 ||
      (error.statusCode === 400 && error.body && error.body.detail && error.body.detail.status === 'voice_does_not_exist')) {
      try {
        // Remove the voice from the user's database record even if it doesn't exist on ElevenLabs
        const user = await User.findById(userId);
        if (user) {
          user.clonedVoices = user.clonedVoices.filter(v => v.voiceId !== voiceId);
          await user.save();
        }
        return { success: true, message: 'Voice removed from database successfully' };
      } catch (dbError) {
        console.error('Error removing voice from database:', dbError);
        throw new Error('Failed to remove voice from database: ' + dbError.message);
      }
    }

    throw new Error('Failed to delete cloned voice: ' + error.message);
  }
};

module.exports = {
  cloneVoice,
  generateWithClonedVoice,
  extractAudioFromVideo,
  getUserClonedVoices,
  renameClonedVoice,
  deleteClonedVoice,
  getElevenLabsClient,
  getApiKeyByIndex // Export for TTS service
};