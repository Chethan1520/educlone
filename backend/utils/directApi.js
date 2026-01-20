// Direct API calls to ElevenLabs to bypass SDK issues
const axios = require('axios');

/**
 * Fetch voices directly from ElevenLabs API
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<Array>} - Array of voices with valid IDs
 */
const fetchVoicesDirect = async (apiKey) => {
  try {
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': apiKey
      }
    });
    
    // Extract voices from response
    const voices = response.data.voices || [];
    
    // Process voices to ensure they have valid IDs
    const validVoices = voices.map(voice => {
      // Ensure voice has a valid ID
      const voiceId = voice.voice_id || voice.id;
      
      if (!voiceId) {
        console.warn('Voice with no ID found:', voice);
        return null;
      }
      
      // Return voice with proper structure
      return {
        voice_id: voiceId,
        name: voice.name,
        category: voice.category,
        description: voice.description,
        labels: voice.labels,
        preview_url: voice.preview_url,
        ...voice // Include all other properties
      };
    }).filter(voice => voice !== null); // Remove null voices
    
    console.log(`Direct API: Fetched ${voices.length} voices, ${validVoices.length} with valid IDs`);
    
    return validVoices;
  } catch (error) {
    console.error('Direct API Error fetching voices:', error.response?.data || error.message);
    throw error;
  }
};

/**
 * Validate a voice ID by fetching voices directly
 * @param {string} voiceId - Voice ID to validate
 * @param {string} apiKey - ElevenLabs API key
 * @returns {Promise<boolean>} - Whether the voice ID is valid
 */
const validateVoiceIdDirect = async (voiceId, apiKey) => {
  try {
    if (!voiceId) return false;
    
    const voices = await fetchVoicesDirect(apiKey);
    return voices.some(voice => voice.voice_id === voiceId);
  } catch (error) {
    console.error('Direct API Error validating voice ID:', error);
    return false;
  }
};

module.exports = {
  fetchVoicesDirect,
  validateVoiceIdDirect
};