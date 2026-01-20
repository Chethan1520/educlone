const axios = require('axios');
const fs = require('fs');
const path = require('path');

// Test the voice isolator endpoint with audio file storage
async function testVoiceIsolatorStorage() {
  try {
    // You'll need to replace this with a valid auth token from a registered user
    const authToken = process.env.TEST_AUTH_TOKEN || 'YOUR_AUTH_TOKEN_HERE';
    
    // Path to test audio file
    const audioFilePath = path.join(__dirname, 'test-audio.wav');
    
    // Check if test file exists
    if (!fs.existsSync(audioFilePath)) {
      console.log('Test audio file not found at:', audioFilePath);
      console.log('Please provide a valid audio file for testing.');
      return;
    }
    
    console.log('Using test audio file:', audioFilePath);
    
    // Create form data
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(audioFilePath));
    formData.append('filename', 'Test Isolated Voice');
    
    console.log('Testing voice isolator with audio storage...');
    console.log('Sending request to: http://localhost:3001/api/voice-isolator/isolate');
    
    // Make request to voice isolator endpoint
    const response = await axios.post('http://localhost:3001/api/voice-isolator/isolate', formData, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        ...formData.getHeaders()
      },
      responseType: 'arraybuffer',
      timeout: 120000 // 2 minute timeout for processing
    });
    
    console.log('Voice isolator response status:', response.status);
    
    if (response.status === 200) {
      console.log('Voice isolation successful!');
      console.log('Response headers:', response.headers);
      
      // Save the isolated audio file
      const outputFilePath = path.join(__dirname, 'isolated-output.mp3');
      fs.writeFileSync(outputFilePath, response.data);
      console.log('Isolated audio saved to:', outputFilePath);
      
      // Check file size
      const stats = fs.statSync(outputFilePath);
      console.log('Output file size:', stats.size, 'bytes');
    }
  } catch (error) {
    console.error('Error testing voice isolator:');
    
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response headers:', error.response.headers);
      
      // Try to parse error response
      try {
        if (Buffer.isBuffer(error.response.data)) {
          const errorText = error.response.data.toString();
          try {
            const errorJson = JSON.parse(errorText);
            console.error('Error response:', errorJson);
          } catch {
            console.error('Error response (text):', errorText.substring(0, 500));
          }
        } else {
          console.error('Error response:', error.response.data);
        }
      } catch (parseError) {
        console.error('Could not parse error response');
      }
    } else {
      console.error('Error message:', error.message);
    }
  }
}

// Run the test
console.log('Voice Isolator Storage Test');
console.log('==========================');
testVoiceIsolatorStorage();