const axios = require('axios');

const fetchElevenLabsVoices = async () => {
  try {
    const response = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': process.env.ELEVENLABS_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    const voices = response.data.voices;
    
    // Filter for default/premade voices
    const defaultVoices = voices.filter(voice => 
      voice.category === 'premade' || voice.category === 'default'
    );

    console.log('\n=== ElevenLabs Available Voices ===');
    console.log(`Total voices found: ${voices.length}`);
    console.log(`Default/Premade voices: ${defaultVoices.length}\n`);

    // Group voices by language
    const voicesByLanguage = {};
    
    defaultVoices.forEach(voice => {
      const language = voice.labels?.language || 'en-US';
      if (!voicesByLanguage[language]) {
        voicesByLanguage[language] = [];
      }
      
      voicesByLanguage[language].push({
        name: voice.name,
        id: voice.voice_id,
        category: voice.category,
        description: voice.labels?.description || '',
        accent: voice.labels?.accent || ''
      });
    });

    // Display organized by language
    Object.keys(voicesByLanguage).sort().forEach(language => {
      console.log(`\n--- ${language} ---`);
      voicesByLanguage[language].forEach(voice => {
        console.log(`  ${voice.name}: ${voice.id} (${voice.category})`);
        if (voice.description) console.log(`    Description: ${voice.description}`);
        if (voice.accent) console.log(`    Accent: ${voice.accent}`);
      });
    });

    // Generate constants file content
    console.log('\n=== Generated Constants ===');
    console.log('Copy this to your frontend constants:');
    
    Object.keys(voicesByLanguage).sort().forEach(language => {
      console.log(`\n"${language}": [`);
      voicesByLanguage[language].forEach(voice => {
        console.log(`  { name: "${voice.name}", id: "${voice.id}" },`);
      });
      console.log('],');
    });

    return voicesByLanguage;
    
  } catch (error) {
    console.error('Error fetching ElevenLabs voices:', error.response?.data || error.message);
    return null;
  }
};

// Run if called directly
if (require.main === module) {
  require('dotenv').config();
  fetchElevenLabsVoices()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { fetchElevenLabsVoices };
