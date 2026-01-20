const axios = require('axios');

// Test script to verify Sarvam language setting functionality
async function testSarvamLanguages() {
  const apiKey = process.env.SARVAM_API_KEY;
  
  if (!apiKey) {
    console.error('SARVAM_API_KEY environment variable is not set');
    return;
  }
  
  // Supported Indian languages as per Sarvam documentation
  const supportedLanguages = [
    { code: 'en-IN', name: 'English (India)' },
    { code: 'hi-IN', name: 'Hindi' },
    { code: 'bn-IN', name: 'Bengali' },
    { code: 'ta-IN', name: 'Tamil' },
    { code: 'te-IN', name: 'Telugu' },
    { code: 'kn-IN', name: 'Kannada' },
    { code: 'ml-IN', name: 'Malayalam' },
    { code: 'mr-IN', name: 'Marathi' },
    { code: 'gu-IN', name: 'Gujarati' },
    { code: 'pa-IN', name: 'Punjabi' },
    { code: 'od-IN', name: 'Odia' }
  ];
  
  // Test text samples for different languages
  const testTexts = {
    'en-IN': 'Welcome to Sarvam AI text to speech service!',
    'hi-IN': 'सर्वम एआई टेक्स्ट टू स्पीच सेवा में आपका स्वागत है!',
    'bn-IN': 'সর্ভাম এআই টেক্সট টু স্পিচ পরিষেবায় আপনাকে স্বাগতম!',
    'ta-IN': 'சர்வம் ஏஐ உரையிலிருந்து பேச்சு சேவைக்கு உங்களை வரவேற்கிறோம்!',
    'te-IN': 'సర్వమ్ ఏఐ టెక్స్ట్ టు స్పీచ్ సేవకు స్వాగతం!',
    'kn-IN': 'ಸರ್ವಮ್ ಏಐ ಪಠ್ಯದಿಂದ ಸ್ಪೀಚ್ ಸೇವೆಗೆ ಸ್ವಾಗತ!',
    'ml-IN': 'സർവം ഏഐ ടെക്സ്റ്റ് ടു സ്പീച്ച് സേവനത്തിലേക്ക് സ്വാഗതം!',
    'mr-IN': 'सर्वम एआय टेक्स्ट टू स्पीच सेवेमध्ये आपले स्वागत आहे!',
    'gu-IN': 'સર્વમ એઆઇ ટેક્સ્ટ ટુ સ્પીચ સેવામાં આપનું સ્વાગત છે!',
    'pa-IN': 'ਸਰਵਮ ਏਆਈ ਟੈਕਸਟ ਟੂ ਸਪੀਚ ਸਰਵਿਸ ਵਿੱਚ ਤੁਹਾਨੂੰ ਜੀ ਆਇਆ ਨੂੰ!',
    'od-IN': 'ସର୍ଭାମ ଏଐ ଟେକ୍ସଟ୍ ଟୁ ସ୍ପିଚ୍ ସେବାକୁ ସ୍ୱାଗତ!'
  };
  
  // Test each language
  for (const lang of supportedLanguages) {
    console.log(`\nTesting language: ${lang.name} (${lang.code})`);
    
    try {
      const response = await axios.post('https://api.sarvam.ai/text-to-speech', {
        text: testTexts[lang.code],
        target_language_code: lang.code,
        speaker: 'anushka',
        model: 'bulbul:v2'
      }, {
        headers: {
          'api-subscription-key': apiKey,
          'Content-Type': 'application/json'
        },
        responseType: 'json'
      });
      
      if (response.data && (response.data.audio || (response.data.audios && response.data.audios[0]))) {
        console.log(`✓ Successfully generated speech for ${lang.name}`);
      } else {
        console.log(`✗ Unexpected response format for ${lang.name}`);
        console.log('Response:', response.data);
      }
    } catch (error) {
      console.log(`✗ Failed to generate speech for ${lang.name}`);
      if (error.response) {
        console.log(`  Status: ${error.response.status}`);
        console.log(`  Error: ${JSON.stringify(error.response.data)}`);
      } else {
        console.log(`  Error: ${error.message}`);
      }
    }
  }
}

// Run the test
testSarvamLanguages().catch(console.error);