const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

/**
 * ElevenLabs Voice Isolator Service
 * 
 * This service handles the isolation of speech from background noise, music, and ambient sounds
 * using the ElevenLabs Voice Isolator API.
 * 
 * Supported file types:
 * - Audio: AAC, AIFF, OGG, MP3, OPUS, WAV, FLAC, M4A
 * - Video: MP4, AVI, MKV, MOV, WMV, FLV, WEBM, MPEG, 3GPP
 * 
 * File size and length limits:
 * - Supports files up to 500MB and 1 hour in length
 * 
 * Cost:
 * - Voice isolator costs 1000 characters for every minute of audio
 */

/**
 * Isolate voice from background noise in an audio/video file
 * @param {Buffer} audioBuffer - The audio/video file buffer
 * @param {string} mimeType - The MIME type of the file
 * @param {string} filename - The original filename
 * @returns {Promise<Buffer>} - The isolated audio as a buffer
 */
const isolateVoice = async (audioBuffer, mimeType, filename) => {
  try {
    // Handle undefined filename by providing a default
    const safeFilename = filename || 'audio_file';
    
    console.log('isolateVoice service called with:', {
      filename: safeFilename,
      mimeType: mimeType,
      bufferSize: audioBuffer.length
    });
    
    // Validate API key
    console.log('ElevenLabs API Key:', process.env.ELEVENLABS_API_KEY ? 'SET' : 'NOT SET');
    if (!process.env.ELEVENLABS_API_KEY) {
      throw new Error('ELEVENLABS_API_KEY environment variable is not set');
    }

    console.log(`Processing voice isolation for file: ${safeFilename} (${(audioBuffer.length / 1024 / 1024).toFixed(2)} MB)`);

    // Validate file extension - ElevenLabs has specific requirements
    const validExtensions = [
      '.aac', '.aiff', '.ogg', '.mp3', '.opus', '.wav', '.flac', '.m4a',
      '.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv', '.webm', '.mpeg', '.3gpp'
    ];
    
    // Extract file extension safely
    let fileExtension = '';
    if (safeFilename && safeFilename.includes('.')) {
      fileExtension = '.' + safeFilename.split('.').pop().toLowerCase();
    } else {
      // Default to .mp3 for audio/mpeg mimetype
      fileExtension = mimeType === 'audio/mpeg' ? '.mp3' : '.wav';
    }
    
    if (!validExtensions.includes(fileExtension)) {
      throw new Error(`File extension ${fileExtension} is not supported. Supported extensions: ${validExtensions.join(', ')}`);
    }

    // Create form data
    const formData = new FormData();
    
    // Append the audio file - Node.js compatible approach
    // According to ElevenLabs API, the field should be named 'audio'
    formData.append('audio', audioBuffer, {
      filename: safeFilename,
      contentType: mimeType
    });
    
    // Add the file_format parameter - this is required by ElevenLabs API
    // For most file types, we'll use 'other'
    formData.append('file_format', 'other');
    
    // Log FormData details for debugging
    console.log('FormData entries:');
    // Note: In Node.js, FormData.entries() may not work the same way as in browser
    console.log(`  audio: [Buffer: ${audioBuffer.length} bytes, filename: ${safeFilename}, contentType: ${mimeType}]`);
    console.log(`  file_format: other`);

    // Log the actual file size being sent
    console.log(`File buffer size: ${audioBuffer.length} bytes`);

    // Configure axios with proper limits for large files
    const axiosConfig = {
      method: 'POST',
      url: 'https://api.elevenlabs.io/v1/audio-isolation',
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        ...formData.getHeaders()
      },
      data: formData,
      responseType: 'arraybuffer', // We want the audio file as a buffer
      maxBodyLength: Infinity, // Allow unlimited request body size
      maxContentLength: Infinity, // Allow unlimited response size
      timeout: 600000 // 10 minutes timeout for large files
    };

    console.log('Sending request to ElevenLabs Voice Isolator API...');
    console.log('Request details:', {
      url: axiosConfig.url,
      method: axiosConfig.method,
      headers: {
        'xi-api-key': '***' + process.env.ELEVENLABS_API_KEY.slice(-4), // Log last 4 chars of API key for debugging
        'content-type': formData.getHeaders()['content-type']
      },
      filename: safeFilename,
      mimeType: mimeType,
      fileSize: audioBuffer.length
    });

    console.log('Making axios request...');
    console.log('About to make request to:', axiosConfig.url);
    const startTime = Date.now();
    const response = await axios(axiosConfig);
    const endTime = Date.now();
    console.log('Axios request completed, response status:', response.status);
    console.log('Request took:', (endTime - startTime) / 1000, 'seconds');

    if (response.data) {
      console.log('Voice isolation completed successfully, response data type:', typeof response.data);
      console.log('Response data length:', response.data.length);
      return response.data; // This will be the audio file as a buffer
    } else {
      throw new Error('Invalid response format from ElevenLabs API');
    }

  } catch (error) {
    // Detailed error logging
    console.error('ElevenLabs Voice Isolator Error Details:');
    console.error('Error message:', error.message);
    
    if (error.response) {
      // API responded with error status
      console.error('Status:', error.response.status);
      console.error('Status Text:', error.response.statusText);
      console.error('Response Headers:', error.response.headers);
      
      // Log more details about the request that failed
      console.error('Request data size:', error.config?.data?.length || 'Unknown');
      
      // Try to parse error response with more robust handling
      let errorMessage = 'Unknown error from ElevenLabs API';
      try {
        // Handle different types of response data
        if (Buffer.isBuffer(error.response.data)) {
          // If it's a buffer, try to convert to string
          const errorText = error.response.data.toString();
          console.log('Raw error response (buffer):', errorText.substring(0, 1000)); // Log first 1000 chars for debugging
            
          try {
            // Try to parse as JSON
            const errorJson = JSON.parse(errorText);
            errorMessage = errorJson.message || 
                            errorJson.detail || 
                            errorJson.error ||
                            errorJson.title ||
                            JSON.stringify(errorJson);
          } catch (jsonParseError) {
            // If not JSON, use the text directly but limit length
            errorMessage = errorText.substring(0, 500) || 'Unknown error from ElevenLabs API';
          }
        } else if (typeof error.response.data === 'object' && error.response.data !== null) {
          // If it's already an object
          console.log('Raw error response (object):', JSON.stringify(error.response.data, null, 2));
          errorMessage = error.response.data.message || 
                        error.response.data.detail || 
                        error.response.data.error ||
                        error.response.data.title ||
                        JSON.stringify(error.response.data).substring(0, 500);
        } else if (typeof error.response.data === 'string') {
          // If it's already a string
          console.log('Raw error response (string):', error.response.data.substring(0, 1000));
          try {
            // Try to parse as JSON
            const errorJson = JSON.parse(error.response.data);
            errorMessage = errorJson.message || 
                          errorJson.detail || 
                          errorJson.error ||
                          errorJson.title ||
                          error.response.data.substring(0, 500);
          } catch (jsonParseError) {
            // If not JSON, use the text directly but limit length
            errorMessage = error.response.data.substring(0, 500) || 'Unknown error from ElevenLabs API';
          }
        } else {
          // Fallback
          errorMessage = `API Error (${error.response.status}): ${error.response.statusText}`;
        }
        
        // Special handling for common ElevenLabs errors
        if (error.response.status === 400) {
          if (errorMessage.includes('file') || errorMessage.includes('File')) {
            errorMessage = `Invalid file: ${errorMessage}`;
          } else if (errorMessage.includes('api') || errorMessage.includes('API')) {
            errorMessage = `API configuration error: ${errorMessage}`;
          } else {
            errorMessage = `Bad request: ${errorMessage}`;
          }
        } else if (error.response.status === 422) {
          // More detailed handling for 422 errors
          if (errorMessage.includes('file') || errorMessage.includes('File')) {
            errorMessage = `File processing error: ${errorMessage}`;
          } else {
            errorMessage = `Unprocessable entity: ${errorMessage}`;
          }
        }
      } catch (parseError) {
        console.error('Error parsing ElevenLabs API response:', parseError);
        // Fallback error message
        errorMessage = `API Error (${error.response.status}): ${error.response.statusText}`;
      }
      
      // Create detailed error message
      const fullErrorMessage = `ElevenLabs API Error (${error.response.status}): ${errorMessage}`;
      throw new Error(fullErrorMessage);
    } else if (error.request) {
      // Request was made but no response received
      console.error('No response received from ElevenLabs API. Request details:', {
        url: error.config?.url,
        method: error.config?.method,
        headers: error.config?.headers
      });
      throw new Error('No response received from ElevenLabs API. Please check your internet connection and API key.');
    } else {
      // Something else happened
      console.error('Request setup error:', error.message);
      throw new Error(`Request failed: ${error.message}`);
    }
  }
};

module.exports = { isolateVoice };