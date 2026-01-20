const axios = require('axios');
const { getVoiceSettings, getDefaultVoiceSettings } = require('../utils/voiceUtils');
const { getApiKeyByIndex } = require('./voiceCloningService');

// Get all available Sarvam API keys from environment variables
const getSarvamApiKeys = () => {
  const keys = [];

  // Add primary key
  if (process.env.SARVAM_API_KEY) {
    keys.push(process.env.SARVAM_API_KEY);
  }

  // Add additional keys if they exist (SARVAM_API_KEY_1, SARVAM_API_KEY_2, etc.)
  for (let i = 1; i <= 10; i++) {
    const key = process.env[`SARVAM_API_KEY_${i}`];
    if (key) {
      keys.push(key);
    }
  }

  return keys;
};

// Simple round-robin load balancer for API keys
let currentKeyIndex = 0;
const getNextSarvamApiKey = () => {
  const keys = getSarvamApiKeys();
  if (keys.length === 0) {
    throw new Error('No Sarvam API keys configured');
  }

  const key = keys[currentKeyIndex];
  currentKeyIndex = (currentKeyIndex + 1) % keys.length;
  return key;
};

const sarvamTTS = async (text, language, voice, options = {}) => {
  try {
    // Validate target_language_code is provided and is one of the supported languages
    const supportedLanguages = [
      'en-IN', 'hi-IN', 'bn-IN', 'ta-IN', 'te-IN',
      'kn-IN', 'ml-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN'
    ];

    if (!language) {
      throw new Error('target_language_code is required for Sarvam TTS');
    }

    if (!supportedLanguages.includes(language)) {
      throw new Error(`Unsupported language code: ${language}. Supported languages are: ${supportedLanguages.join(', ')}`);
    }

    // Normalize and validate speaker against Sarvam's allowed speaker names (lowercase)
    const sarvamAllowedSpeakers = [
      'anushka', 'abhilash', 'manisha', 'vidya', 'arya', 'karun', 'hitesh', 'aditya', 'isha', 'ritu', 'chirag', 'harsh', 'sakshi', 'priya', 'neha', 'rahul', 'pooja', 'rohan', 'simran', 'kavya', 'anjali', 'sneha', 'kiran', 'vikram', 'rajesh', 'sunita', 'tara', 'anirudh', 'kriti', 'ishaan'
    ];

    const formattedVoice = (() => {
      const defaultVoice = 'anushka';
      if (!voice) return defaultVoice;
      const normalized = String(voice).trim().toLowerCase();

      // Direct match
      if (sarvamAllowedSpeakers.includes(normalized)) return normalized;

      // Try to match by removing spaces or common punctuation (e.g. UI may send 'Anushka ', 'Anushka', 'anushka')
      const compact = normalized.replace(/[^a-z0-9]/g, '');
      const found = sarvamAllowedSpeakers.find(s => s === compact || s.replace(/[^a-z0-9]/g, '') === compact || compact.includes(s) || s.includes(compact));
      if (found) return found;

      // If no match, throw a clear validation error before calling the API to avoid 400 responses
      throw new Error(`Unsupported Sarvam speaker: '${voice}'. Supported speakers are: ${sarvamAllowedSpeakers.join(', ')}`);
    })();

    // Handle audio format options based on Sarvam's supported formats
    const audioFormat = options.audio_format || 'wav';
    const sampleRate = options.sample_rate || 22050;

    // Simple function to split text into chunks of max 500 characters
    const splitTextIntoChunks = (text, maxLength = 500) => {
      const chunks = [];

      // If text is already within limit, return as single chunk
      if (text.length <= maxLength) {
        return [text];
      }

      // Simple word-based splitting to avoid cutting words
      let currentChunk = '';
      const words = text.split(' ');

      for (const word of words) {
        // Add 1 for the space that would be between words
        const wordWithSpace = currentChunk ? ' ' + word : word;

        // If adding this word would exceed the limit and we already have content
        if (currentChunk.length + wordWithSpace.length > maxLength && currentChunk.length > 0) {
          chunks.push(currentChunk);
          currentChunk = word;
        } else {
          currentChunk += wordWithSpace;
        }

        // If current chunk is at or over the limit, save it
        if (currentChunk.length >= maxLength) {
          chunks.push(currentChunk);
          currentChunk = '';
        }
      }

      // Add any remaining text
      if (currentChunk) {
        chunks.push(currentChunk);
      }

      return chunks;
    };

    // Split text into chunks of max 500 characters
    const chunks = splitTextIntoChunks(text, 500);
    console.log(`Splitting text into ${chunks.length} chunks for Sarvam TTS`);
    console.log(`Original text length: ${text.length} characters`);

    // Log full chunks for debugging
    chunks.forEach((chunk, index) => {
      console.log(`Chunk ${index + 1}: ${chunk.length} characters`);
    });

    // Process up to 3 chunks (Sarvam limit)
    const chunksToProcess = chunks.slice(0, 3);
    if (chunks.length > 3) {
      console.warn(`Text split into ${chunks.length} chunks, but Sarvam only supports up to 3 texts per request. Processing first 3 chunks only.`);
    }

    // If we have only one chunk, process it directly
    if (chunksToProcess.length === 1) {
      const chunk = chunksToProcess[0];
      console.log(`Processing single chunk: ${chunk.length} characters`);

      const requestBody = {
        text: chunk,
        target_language_code: language,
        speaker: formattedVoice,
        model: 'bulbul:v2',
        // Use Sarvam's recommended parameter ranges
        pitch: Math.max(-0.75, Math.min(0.75, options.pitch || 0)), // Sarvam recommends -0.75 to 0.75
        pace: Math.max(0.3, Math.min(3.0, options.pace || 1.0)), // Sarvam recommends 0.3 to 3.0
        loudness: Math.max(0.1, Math.min(3.0, options.loudness || 1.0)), // Sarvam recommends 0.1 to 3.0
        speech_sample_rate: sampleRate,
        enable_preprocessing: options.enable_preprocessing || false // Default is false per Sarvam documentation
      };

      // Only add audio_format if it's not the default 'wav'
      if (audioFormat && audioFormat !== 'wav') {
        requestBody.audio_format = audioFormat;
      }

      // Get API key using round-robin
      const apiKey = getNextSarvamApiKey();
      console.log(`Using Sarvam API key index: ${currentKeyIndex}`);

      const response = await axios.post('https://api.sarvam.ai/text-to-speech', requestBody, {
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json'
        },
        responseType: 'json'
      });

      console.log('Sarvam response status:', response.status);

      // Handle the JSON response from Sarvam
      const responseData = response.data;

      if (responseData && responseData.audios && responseData.audios[0]) {
        // Sarvam returns base64 audio in response.data.audios[0]
        const base64Audio = responseData.audios[0];
        console.log('Found audio in audios array, length:', base64Audio.length);
        return Buffer.from(base64Audio, 'base64');
      } else if (responseData && responseData.audio) {
        // Alternative response format
        const base64Audio = responseData.audio;
        console.log('Found audio in audio field, length:', base64Audio.length);
        return Buffer.from(base64Audio, 'base64');
      } else if (responseData && typeof responseData === 'string') {
        // Direct base64 string
        console.log('Response is direct base64 string, length:', responseData.length);
        return Buffer.from(responseData, 'base64');
      } else {
        console.error('Unexpected response format:', responseData);
        throw new Error('Unexpected response format from Sarvam API');
      }
    }

    // For multiple chunks, process them in parallel using multiple API accounts
    console.log(`Processing ${chunksToProcess.length} chunks in parallel using multiple API accounts`);

    // Get available API keys
    const apiKeys = getSarvamApiKeys();
    console.log(`Available Sarvam API keys: ${apiKeys.length}`);

    // Process chunks in parallel
    const processChunk = async (chunk, index) => {
      console.log(`Processing chunk ${index + 1}/${chunksToProcess.length}: ${chunk.length} characters`);

      const requestBody = {
        text: chunk,
        target_language_code: language,
        speaker: formattedVoice,
        model: 'bulbul:v2',
        // Use Sarvam's recommended parameter ranges
        pitch: Math.max(-0.75, Math.min(0.75, options.pitch || 0)), // Sarvam recommends -0.75 to 0.75
        pace: Math.max(0.3, Math.min(3.0, options.pace || 1.0)), // Sarvam recommends 0.3 to 3.0
        loudness: Math.max(0.1, Math.min(3.0, options.loudness || 1.0)), // Sarvam recommends 0.1 to 3.0
        speech_sample_rate: sampleRate,
        enable_preprocessing: options.enable_preprocessing || false // Default is false per Sarvam documentation
      };

      // Only add audio_format if it's not the default 'wav'
      if (audioFormat && audioFormat !== 'wav') {
        requestBody.audio_format = audioFormat;
      }

      // Distribute requests across available API keys
      const apiKey = apiKeys[index % apiKeys.length] || apiKeys[0];
      console.log(`Using Sarvam API key ${index % apiKeys.length} for chunk ${index + 1}`);

      try {
        const response = await axios.post('https://api.sarvam.ai/text-to-speech', requestBody, {
          headers: {
            'api-subscription-key': apiKey,
            'Content-Type': 'application/json'
          },
          responseType: 'json'
        });

        console.log(`Sarvam response for chunk ${index + 1} status:`, response.status);

        // Handle the JSON response from Sarvam
        const responseData = response.data;

        if (responseData && responseData.audios && responseData.audios[0]) {
          // Sarvam returns base64 audio in response.data.audios[0]
          const base64Audio = responseData.audios[0];
          console.log(`Found audio for chunk ${index + 1} in audios array, length:`, base64Audio.length);
          return Buffer.from(base64Audio, 'base64');
        } else if (responseData && responseData.audio) {
          // Alternative response format
          const base64Audio = responseData.audio;
          console.log(`Found audio for chunk ${index + 1} in audio field, length:`, base64Audio.length);
          return Buffer.from(base64Audio, 'base64');
        } else if (responseData && typeof responseData === 'string') {
          // Direct base64 string
          console.log(`Response for chunk ${index + 1} is direct base64 string, length:`, responseData.length);
          return Buffer.from(responseData, 'base64');
        } else {
          console.error(`Unexpected response format for chunk ${index + 1}:`, responseData);
          throw new Error(`Unexpected response format from Sarvam API for chunk ${index + 1}`);
        }
      } catch (chunkError) {
        console.error(`Error processing chunk ${index + 1}:`, chunkError);
        throw chunkError;
      }
    };

    // Process all chunks in parallel
    const audioBuffers = await Promise.all(
      chunksToProcess.map((chunk, index) => processChunk(chunk, index))
    );

    // Combine all audio buffers properly for WAV files
    console.log(`Combining ${audioBuffers.length} audio buffers`);
    console.log(`Audio buffer sizes:`, audioBuffers.map((buf, i) => `Buffer ${i + 1}: ${buf.length} bytes`));

    // For WAV files, we need to properly concatenate them, not just byte concat
    if (audioBuffers.length > 1) {
      // Try to properly concatenate WAV files by removing headers from all but the first
      const combinedAudio = concatenateWavFiles(audioBuffers);
      console.log(`Combined WAV audio buffer length: ${combinedAudio.length}`);
      return combinedAudio;
    } else {
      const combinedAudio = Buffer.concat(audioBuffers);
      console.log(`Combined audio buffer length: ${combinedAudio.length}`);
      return combinedAudio;
    }
  } catch (error) {
    console.error('Sarvam TTS error:', error);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);

      // Provide more specific error messages based on Sarvam's API
      if (error.response.status === 401) {
        throw new Error('Invalid Sarvam API key. Please check your SARVAM_API_KEY environment variable.');
      } else if (error.response.status === 429) {
        throw new Error('Sarvam API rate limit exceeded. Please try again later.');
      } else if (error.response.status === 400) {
        const errorMsg = error.response.data?.detail || error.response.data?.message || 'Invalid request to Sarvam API';
        throw new Error(`Sarvam API error: ${errorMsg}`);
      } else if (error.response.status >= 500) {
        throw new Error('Sarvam API is currently experiencing issues. Please try again later.');
      }
    } else if (error.request) {
      console.error('No response received from Sarvam API');
      throw new Error('Unable to connect to Sarvam API. Please check your internet connection.');
    }

    throw new Error('Failed to generate speech with Sarvam: ' + error.message);
  }
};

// Function to properly concatenate WAV files
const concatenateWavFiles = (wavBuffers) => {
  if (wavBuffers.length === 0) return Buffer.alloc(0);
  if (wavBuffers.length === 1) return wavBuffers[0];

  try {
    // Use the first buffer as the base (keep its header)
    const firstBuffer = wavBuffers[0];

    // Extract audio data from all buffers (skip headers)
    const audioDataChunks = [];

    for (let i = 0; i < wavBuffers.length; i++) {
      const buffer = wavBuffers[i];

      // Parse WAV header to find where audio data starts
      // WAV header is typically 44 bytes, but let's be more careful
      if (buffer.length < 44) {
        // If buffer is too small, just use it as-is
        audioDataChunks.push(buffer);
        continue;
      }

      // Check if it's a valid WAV file by looking for "RIFF" and "WAVE" markers
      const isRiff = buffer.slice(0, 4).toString() === 'RIFF';
      const isWave = buffer.slice(8, 12).toString() === 'WAVE';

      if (isRiff && isWave && i > 0) {
        // For buffers after the first, skip the header and extract audio data
        // Find the "data" chunk
        let dataOffset = 12; // Start after "RIFF" and file size and "WAVE"

        // Look for "fmt " and "data" chunks
        while (dataOffset < buffer.length - 8) {
          const chunkId = buffer.slice(dataOffset, dataOffset + 4).toString();
          const chunkSize = buffer.readUInt32LE(dataOffset + 4);

          if (chunkId === 'data') {
            // Found the data chunk, extract audio data
            const audioData = buffer.slice(dataOffset + 8);
            audioDataChunks.push(audioData);
            break;
          }

          // Move to next chunk
          dataOffset += 8 + chunkSize;
          // Ensure even alignment
          if (chunkSize % 2 === 1) dataOffset++;
        }
      } else if (isRiff && isWave && i === 0) {
        // For the first buffer, keep the entire header
        audioDataChunks.push(buffer);
      } else {
        // If not a valid WAV file, just use the buffer as-is
        audioDataChunks.push(buffer);
      }
    }

    // Concatenate all chunks
    return Buffer.concat(audioDataChunks);
  } catch (error) {
    console.warn('Error concatenating WAV files properly, falling back to simple concatenation:', error.message);
    // Fallback to simple concatenation
    return Buffer.concat(wavBuffers);
  }
};

const elevenlabsTTS = async (text, language, voice, options = {}, apiKey = null) => {
  let lastError = null;
  const maxKeys = 5;

  // If a specific key is provided (e.g. for a cloned voice), use ONLY that key
  if (apiKey) {
    try {
      return await _performElevenLabsTTS(text, language, voice, options, apiKey);
    } catch (error) {
      console.error('ElevenLabs TTS error with provided key:', error.message);
      throw error;
    }
  }

  // Otherwise, try available keys in order (fallback logic)
  for (let i = 0; i < maxKeys; i++) {
    const currentApiKey = getApiKeyByIndex(i);
    if (!currentApiKey) {
      if (i > 0) break; // No more keys to try
      continue;
    }

    try {
      console.log(`Attempting ElevenLabs TTS with API key index ${i}...`);
      return await _performElevenLabsTTS(text, language, voice, options, currentApiKey);
    } catch (error) {
      console.error(`Failed ElevenLabs TTS with API key index ${i}:`, error.message);
      lastError = error;

      const statusCode = error.status || error.statusCode || (error.response && error.response.status);
      const isLimitOrNetworkError =
        statusCode === 429 ||
        statusCode === 403 ||
        statusCode === 401 ||
        !statusCode || // Network error
        error.message.includes('limit') ||
        error.message.includes('quota') ||
        error.message.includes('fetch failed') ||
        error.message.includes('ECONNRESET') ||
        error.message.includes('ETIMEDOUT');

      if (isLimitOrNetworkError && i < maxKeys - 1) {
        console.log(`Potential limit or network error on key index ${i}, attempting fallback to next key...`);
        continue;
      } else {
        throw error;
      }
    }
  }

  throw lastError || new Error('Failed to generate speech with ElevenLabs (all keys failed)');
};

// Internal helper for actual API call
const _performElevenLabsTTS = async (text, language, voice, options, apiKey) => {
  // Get voice settings for the specific voice, or default settings if voice is not specified
  let voiceSettings;
  if (voice) {
    try {
      voiceSettings = await getVoiceSettings(voice, apiKey);
    } catch (error) {
      console.warn(`Failed to fetch settings for voice ${voice}, using default settings:`, error.message);
      voiceSettings = await getDefaultVoiceSettings(apiKey);
    }
  } else {
    voiceSettings = await getDefaultVoiceSettings(apiKey);
  }

  // Apply any overrides from options
  if (options.pitch !== undefined) {
    // Map pitch to stability (0.0 to 1.0 range)
    voiceSettings.stability = Math.max(0, Math.min(1, (options.pitch + 0.75) / 1.5));
  }

  if (options.pace !== undefined) {
    // Map pace to speed (0.5 to 2.0 range for ElevenLabs)
    voiceSettings.speed = Math.max(0.5, Math.min(2.0, options.pace));
  }

  const response = await axios.post(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
    text,
    model_id: "eleven_flash_v2_5",
    voice_settings: voiceSettings
  }, {
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json'
    },
    responseType: 'arraybuffer'
  });

  return response.data;
};

module.exports = { sarvamTTS, elevenlabsTTS };