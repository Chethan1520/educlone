require('dotenv').config();
const axios = require('axios');

const apiKey = process.env.ELEVENLABS_API_KEY;
if (!apiKey) {
  console.error('ELEVENLABS_API_KEY not found in environment');
  process.exit(1);
}

(async () => {
  try {
    const res = await axios.get('https://api.elevenlabs.io/v1/voices', {
      headers: {
        'xi-api-key': apiKey
      }
    });
    const voices = res.data.voices || res.data;
    console.log(JSON.stringify(voices, null, 2));
  } catch (err) {
    console.error('Error fetching voices:', err.response?.status, err.response?.data || err.message);
    process.exit(1);
  }
})();
