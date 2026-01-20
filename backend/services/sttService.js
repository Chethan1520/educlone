const axios = require('axios');
const FormData = require('form-data');

// Sarvam Speech-to-Text Translate (Indian to English) - Official API
const sarvamSTTTranslate = async (audioBuffer, options = {}) => {
  try {
    console.log('=== Sarvam STT Translate (Indian to English) ===');
    console.log('Using Saaras model for speech-to-text translation');
    
    const formData = new FormData();
    const { Readable } = require('stream');
    
    // Convert buffer to stream for form-data compatibility
    const audioStream = new Readable({
      read() {
        this.push(audioBuffer);
        this.push(null); // End the stream
      }
    });
    
    // Determine file extension and content type based on audio format
    let filename = 'audio.wav';
    let contentType = 'audio/wav';
    
    if (options.mimetype) {
      contentType = options.mimetype;
      // Map common MIME types to file extensions
      const mimeToExt = {
        'audio/wav': '.wav',
        'audio/mp3': '.mp3',
        'audio/mpeg': '.mp3',
        'audio/ogg': '.ogg',
        'audio/aac': '.aac',
        'audio/aiff': '.aiff',
        'audio/opus': '.opus',
        'audio/flac': '.flac',
        'audio/mp4': '.m4a',
        'audio/x-m4a': '.m4a',
        'audio/amr': '.amr',
        'audio/x-ms-wma': '.wma',
        'audio/webm': '.webm'
      };
      const ext = mimeToExt[options.mimetype] || '.wav';
      filename = `audio${ext}`;
    }
    
    console.log(`Using audio format: ${contentType}, filename: ${filename}`);
    console.log('Audio buffer size:', audioBuffer.length, 'bytes');
    
    formData.append('file', audioStream, {
      filename: filename,
      contentType: contentType
    });
    
    // Use Saaras model for translation (as per official docs)
    formData.append('model', options.model || 'saaras:v2.5');
    
    // Optional: Add conversation context for better accuracy
    if (options.prompt) {
      console.log('Adding context prompt:', options.prompt);
      formData.append('prompt', options.prompt);
    }
    
    // Optional: Audio codec specification (mainly for PCM files)
    if (options.input_audio_codec) {
      formData.append('input_audio_codec', options.input_audio_codec);
    }
    
    console.log('Sending request to Sarvam STT Translate API...');
    console.log('Endpoint: https://api.sarvam.ai/speech-to-text-translate');
    
    const response = await axios.post('https://api.sarvam.ai/speech-to-text-translate', formData, {
      headers: {
        'api-subscription-key': process.env.SARVAM_API_KEY,
        ...formData.getHeaders()
      },
      timeout: 60000 // 1 minute timeout
    });
    
    console.log('Sarvam STT Translate response received successfully');
    console.log('Detected language:', response.data.language_code);
    console.log('Translation preview:', response.data.transcript.substring(0, 100) + '...');
    
    return response.data;
  } catch (error) {
    console.error('Sarvam STT Translate error details:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response data:', error.response.data);
      console.error('Response headers:', error.response.headers);
      
      // Provide more specific error messages based on status codes
      if (error.response.status === 401) {
        throw new Error('Invalid Sarvam API key. Please check your SARVAM_API_KEY environment variable.');
      } else if (error.response.status === 429) {
        throw new Error('Sarvam API rate limit exceeded. Please try again later.');
      } else if (error.response.status === 400) {
        const errorMsg = error.response.data?.error?.message || 'Invalid request to Sarvam API';
        throw new Error(`Sarvam API error: ${errorMsg}`);
      } else if (error.response.status >= 500) {
        throw new Error('Sarvam API is currently experiencing issues. Please try again later.');
      }
    } else if (error.request) {
      console.error('No response received from Sarvam API');
      throw new Error('Unable to connect to Sarvam API. Please check your internet connection.');
    }
    
    console.error('General error:', error.message);
    throw new Error('Failed to translate speech with Sarvam: ' + error.message);
  }
};

const sarvamSTT = async (audioBuffer, language, options = {}) => {
  try {
    // Validate inputs
    if (!audioBuffer) {
      throw new Error('Audio buffer is required');
    }
    
    if (!process.env.SARVAM_API_KEY) {
      throw new Error('SARVAM_API_KEY is not configured');
    }
    
    console.log('Sarvam STT - Processing audio with language:', language);
    
    const formData = new FormData();
    const { Readable } = require('stream');
    
    // Convert buffer to stream for form-data compatibility
    const audioStream = new Readable({
      read() {
        this.push(audioBuffer);
        this.push(null); // End the stream
      }
    });
    
    // Determine file extension and content type based on audio format
    let filename = 'audio.wav';
    let contentType = 'audio/wav';
    
    if (options.mimetype) {
      contentType = options.mimetype;
      // Map common MIME types to file extensions
      const mimeToExt = {
        'audio/wav': '.wav',
        'audio/mp3': '.mp3',
        'audio/mpeg': '.mp3',
        'audio/ogg': '.ogg',
        'audio/aac': '.aac',
        'audio/aiff': '.aiff',
        'audio/opus': '.opus',
        'audio/flac': '.flac',
        'audio/mp4': '.m4a',
        'audio/x-m4a': '.m4a',
        'audio/amr': '.amr',
        'audio/x-ms-wma': '.wma',
        'audio/webm': '.webm'
      };
      const ext = mimeToExt[options.mimetype] || '.wav';
      filename = `audio${ext}`;
    }
    
    console.log(`Using audio format: ${contentType}, filename: ${filename}`);
    
    // Language code handling (supports 'unknown' for auto-detection)
    // Sarvam supported languages: Indian languages + English
    const allowedLangs = [
      'unknown', 'hi-IN', 'bn-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 
      'pa-IN', 'ta-IN', 'te-IN', 'en-IN', 'gu-IN', 'as-IN', 'ur-IN'
    ];
    
    let langCode = language || 'unknown';
    if (!allowedLangs.includes(langCode)) {
      console.log(`Invalid language code '${langCode}', defaulting to 'unknown' for auto-detection`);
      langCode = 'unknown';
    }
    
    console.log('FormData configuration:');
    console.log('- File field name: file');
    console.log('- Model:', options.model || 'saarika:v2.5');
    console.log('- Language code:', langCode);
    console.log('- Audio buffer size:', audioBuffer.length, 'bytes');
    
    formData.append('file', audioStream, {
      filename: filename,
      contentType: contentType
    });
    
    // Use Saarika model for transcription (as per official docs)
    formData.append('model', options.model || 'saarika:v2.5');
    
    console.log('Using Sarvam language code:', langCode);
    formData.append('language_code', langCode);
    
    // Advanced features from Sarvam API
    if (options.with_timestamps !== undefined) {
      formData.append('with_timestamps', options.with_timestamps.toString());
    }
    
    if (options.with_diarization !== undefined) {
      formData.append('with_diarization', options.with_diarization.toString());
    }
    
    if (options.num_speakers && options.with_diarization) {
      formData.append('num_speakers', options.num_speakers.toString());
    }
    
    if (options.prompt) {
      formData.append('prompt', options.prompt);
    }
    
    if (options.input_audio_codec) {
      formData.append('input_audio_codec', options.input_audio_codec);
    }

    console.log('Sending request to Sarvam STT API...');
    const response = await axios.post('https://api.sarvam.ai/speech-to-text', formData, {
      headers: {
        'api-subscription-key': process.env.SARVAM_API_KEY,
        ...formData.getHeaders()
      },
      timeout: 60000 // 1 minute timeout
    });

    console.log('Sarvam STT response received successfully');
    // Return full Sarvam response for richer frontend use
    return response.data;
  } catch (error) {
    console.error('Sarvam STT error details:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Response data:', error.response.data);
      console.error('Response headers:', error.response.headers);
      
      // Provide more specific error messages
      if (error.response.status === 401) {
        throw new Error('Invalid Sarvam API key. Please check your SARVAM_API_KEY environment variable.');
      } else if (error.response.status === 429) {
        throw new Error('Sarvam API rate limit exceeded. Please try again later.');
      } else if (error.response.status === 400) {
        const errorMsg = error.response.data?.error?.message || 'Invalid request to Sarvam API';
        throw new Error(`Sarvam API error: ${errorMsg}`);
      } else if (error.response.status >= 500) {
        throw new Error('Sarvam API is currently experiencing issues. Please try again later.');
      }
    } else if (error.request) {
      console.error('No response received from Sarvam API');
      throw new Error('Unable to connect to Sarvam API. Please check your internet connection.');
    }
    
    console.error('General error:', error.message);
    throw new Error('Failed to transcribe with Sarvam: ' + error.message);
  }
};

const elevenlabsSTT = async (audioBuffer, language, options = {}) => {
  try {
    const FormData = require('form-data');
    const { Readable } = require('stream');
    
    const formData = new FormData();
    
    // Convert buffer to stream for form-data compatibility
    const audioStream = new Readable({
      read() {
        this.push(audioBuffer);
        this.push(null); // End the stream
      }
    });
    
    // Determine file extension and content type based on audio format
    let filename = 'audio.wav';
    let contentType = 'audio/wav';
    
    if (options.mimetype) {
      contentType = options.mimetype;
      // Map common MIME types to file extensions
      const mimeToExt = {
        'audio/wav': '.wav',
        'audio/mp3': '.mp3',
        'audio/mpeg': '.mp3',
        'audio/ogg': '.ogg',
        'audio/aac': '.aac',
        'audio/aiff': '.aiff',
        'audio/opus': '.opus',
        'audio/flac': '.flac',
        'audio/mp4': '.m4a',
        'audio/x-m4a': '.m4a',
        'audio/amr': '.amr',
        'audio/x-ms-wma': '.wma',
        'audio/webm': '.webm'
      };
      const ext = mimeToExt[options.mimetype] || '.wav';
      filename = `audio${ext}`;
    }
    
    console.log(`Using audio format: ${contentType}, filename: ${filename}`);
    
    formData.append('file', audioStream, {
      filename: filename,
      contentType: contentType
    });
    formData.append('model_id', 'scribe_v1');
    // Note: Not sending language parameter for automatic detection with scribe_v1

    const response = await axios.post('https://api.elevenlabs.io/v1/speech-to-text', formData, {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        ...formData.getHeaders()
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 300000 // 5 minutes timeout for large files
    });

    return response.data.text;
  } catch (error) {
    console.error('ElevenLabs STT error:', error);
    if (error.response) {
      console.error('Error response:', error.response.data);
      throw new Error(`ElevenLabs API Error (${error.response.status}): ${error.response.data?.message || error.response.statusText}`);
    }
    throw new Error('Failed to transcribe with ElevenLabs');
  }
};

/**
 * ElevenLabs Speech-to-Text API using scribe_v1 model
 * @param {string} audioFilePath - Local path to audio file (WAV or MP3)
 * @returns {Promise<string>} - Transcribed text
 * @throws {Error} - API error with detailed response
 */
const elevenlabsSTTWithScribe = async (audioFilePath) => {
  try {
    // Validate API key
    if (!process.env.ELEVENLABS_API_KEY) {
      throw new Error('ELEVENLABS_API_KEY environment variable is not set');
    }

    // Validate file path
    if (!audioFilePath || typeof audioFilePath !== 'string') {
      throw new Error('Invalid audio file path provided');
    }

    // Check if file exists (basic validation)
    const fs = require('fs');
    if (!fs.existsSync(audioFilePath)) {
      throw new Error(`Audio file not found: ${audioFilePath}`);
    }

    // Get file stats for validation
    const stats = fs.statSync(audioFilePath);
    if (!stats.isFile()) {
      throw new Error(`Path is not a file: ${audioFilePath}`);
    }

    // Validate file extension
    const fileExtension = audioFilePath.toLowerCase().split('.').pop();
    if (!['wav', 'mp3'].includes(fileExtension)) {
      throw new Error('Audio file must be WAV or MP3 format');
    }

    console.log(`Processing audio file: ${audioFilePath} (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);

    // Create form data
    const FormData = require('form-data');
    const formData = new FormData();
    
    // Append the audio file as a stream
    formData.append('audio', fs.createReadStream(audioFilePath));
    formData.append('model_id', 'scribe_v1');
    // Note: Not sending language parameter for automatic detection

    // Configure axios with proper limits for large files
    const axiosConfig = {
      method: 'POST',
      url: 'https://api.elevenlabs.io/v1/speech-to-text',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        ...formData.getHeaders()
      },
      data: formData,
      maxBodyLength: Infinity, // Allow unlimited request body size
      maxContentLength: Infinity, // Allow unlimited response size
      timeout: 300000 // 5 minutes timeout for large files
    };

    console.log('Sending request to ElevenLabs Speech-to-Text API...');
    const response = await axios(axiosConfig);

    if (response.data && response.data.text) {
      console.log('Transcription completed successfully');
      return response.data.text;
    } else {
      throw new Error('Invalid response format from ElevenLabs API');
    }

  } catch (error) {
    // Detailed error logging
    console.error('ElevenLabs STT Error Details:');
    console.error('Error message:', error.message);
    
    if (error.response) {
      // API responded with error status
      console.error('Status:', error.response.status);
      console.error('Status Text:', error.response.statusText);
      console.error('Response Headers:', error.response.headers);
      console.error('Response Data:', JSON.stringify(error.response.data, null, 2));
      
      // Create detailed error message
      const errorMessage = `ElevenLabs API Error (${error.response.status}): ${
        error.response.data?.message || error.response.statusText || 'Unknown error'
      }`;
      throw new Error(errorMessage);
    } else if (error.request) {
      // Request was made but no response received
      console.error('No response received from ElevenLabs API');
      console.error('Request details:', error.request);
      throw new Error('No response received from ElevenLabs API. Please check your internet connection and API key.');
    } else {
      // Something else happened
      console.error('Request setup error:', error.message);
      throw new Error(`Request failed: ${error.message}`);
    }
  }
};

module.exports = { sarvamSTT, elevenlabsSTT, sarvamSTTTranslate, elevenlabsSTTWithScribe };