// Utility functions for voice handling
const { ElevenLabsClient } = require("@elevenlabs/elevenlabs-js");
const { fetchVoicesDirect, validateVoiceIdDirect } = require("./directApi");
const axios = require('axios');

// ElevenLabs API base URL
const ELEVENLABS_API_BASE = 'https://api.elevenlabs.io/v1';
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;

/**
 * Fetch voices with proper validation to avoid undefined voice IDs
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<Array>} - Array of validated voices
 */
const fetchValidVoices = async (apiKey) => {
  try {
    // Try direct API first as it's more reliable
    console.log('Fetching voices using direct API...');
    const voices = await fetchVoicesDirect(apiKey);
    return voices;
  } catch (directError) {
    console.warn('Direct API failed, falling back to SDK:', directError.message);
    
    // Fallback to SDK if direct API fails
    try {
      const client = new ElevenLabsClient({ apiKey });
      const voicesResponse = await client.voices.getAll();
      
      // Process voices from SDK response
      let voicesArray = [];
      
      if (Array.isArray(voicesResponse)) {
        voicesArray = voicesResponse;
      } else if (voicesResponse && voicesResponse.voices) {
        voicesArray = voicesResponse.voices;
      }
      
      // Process voices to ensure they have valid IDs
      const validVoices = voicesArray.map(voice => {
        // Try to get voice ID from various possible properties
        let voiceId = voice.voice_id || voice.id;
        
        if (!voiceId) {
          console.warn('Voice with no ID found:', voice);
          return null;
        }
        
        // Return voice with proper ID
        return {
          ...voice,
          voice_id: voiceId
        };
      }).filter(voice => voice !== null);
      
      console.log(`SDK: Processed ${voicesArray.length} voices, ${validVoices.length} with valid IDs`);
      return validVoices;
    } catch (sdkError) {
      console.error('Both direct API and SDK failed:', sdkError.message);
      throw sdkError;
    }
  }
};

/**
 * Validate a voice ID exists in the available voices
 * @param {string} voiceId - Voice ID to validate
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<boolean>} - Whether the voice ID is valid
 */
const validateVoiceId = async (voiceId, apiKey) => {
  try {
    if (!voiceId) return false;
    
    // Try direct API validation first
    try {
      return await validateVoiceIdDirect(voiceId, apiKey);
    } catch (directError) {
      console.warn('Direct validation failed, falling back to SDK validation:', directError.message);
      // Fallback to fetching all voices and checking
      const voices = await fetchValidVoices(apiKey);
      return voices.some(voice => voice.voice_id === voiceId);
    }
  } catch (error) {
    console.error('Error validating voice ID:', error);
    return false;
  }
};

/**
 * Get default voice settings
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<Object>} - Default voice settings
 */
const getDefaultVoiceSettings = async (apiKey) => {
  try {
    const response = await axios.get(`${ELEVENLABS_API_BASE}/voices/settings/default`, {
      headers: {
        'xi-api-key': apiKey
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching default voice settings:', error);
    throw new Error('Failed to fetch default voice settings');
  }
};

/**
 * Get voice settings for a specific voice
 * @param {string} voiceId - Voice ID
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<Object>} - Voice settings
 */
const getVoiceSettings = async (voiceId, apiKey) => {
  try {
    const response = await axios.get(`${ELEVENLABS_API_BASE}/voices/${voiceId}/settings`, {
      headers: {
        'xi-api-key': apiKey
      }
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching voice settings for ${voiceId}:`, error);
    throw new Error(`Failed to fetch voice settings for voice ${voiceId}`);
  }
};

/**
 * Edit voice settings for a specific voice
 * @param {string} voiceId - Voice ID
 * @param {Object} settings - Voice settings to update
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<Object>} - Response status
 */
const editVoiceSettings = async (voiceId, settings, apiKey) => {
  try {
    // First, get the current voice settings
    const currentSettings = await getVoiceSettings(voiceId, apiKey);
    
    // Merge the provided settings with the current settings to ensure all required fields are present
    // Note: speed is not part of voice settings in ElevenLabs API
    const completeSettings = {
      stability: settings.stability !== null && settings.stability !== undefined 
        ? settings.stability 
        : currentSettings.stability,
      similarity_boost: settings.similarity_boost !== null && settings.similarity_boost !== undefined 
        ? settings.similarity_boost 
        : currentSettings.similarity_boost,
      style: settings.style !== null && settings.style !== undefined 
        ? settings.style 
        : currentSettings.style,
      use_speaker_boost: settings.use_speaker_boost !== null && settings.use_speaker_boost !== undefined 
        ? settings.use_speaker_boost 
        : currentSettings.use_speaker_boost
    };
    
    const response = await axios.post(`${ELEVENLABS_API_BASE}/voices/${voiceId}/settings/edit`, completeSettings, {
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    console.error(`Error editing voice settings for ${voiceId}:`, error);
    throw new Error(`Failed to edit voice settings for voice ${voiceId}`);
  }
};

module.exports = {
  fetchValidVoices,
  validateVoiceId,
  getDefaultVoiceSettings,
  getVoiceSettings,
  editVoiceSettings
};