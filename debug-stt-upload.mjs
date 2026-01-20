import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

// Debug script to verify STT endpoint with detailed logging
async function debugSTTEndpoint() {
  try {
    console.log('=== STT Endpoint Debug Test ===');
    
    // Check if we have an audio file to test with
    const audioFilePath = path.join(process.cwd(), 'test-audio.wav');
    
    if (!fs.existsSync(audioFilePath)) {
      console.log('Test audio file not found.');
      return;
    }
    
    // Create FormData
    const formData = new FormData();
    
    // Log what we're about to append
    console.log('Appending audio file with field name: audio');
    console.log('File details:');
    console.log('  - Filename: test-audio.wav');
    console.log('  - Content-Type: audio/wav');
    
    // Append the audio file (must use field name 'audio' as expected by the endpoint)
    // Use a stream instead of a buffer
    const audioStream = fs.createReadStream(audioFilePath);
    formData.append('audio', audioStream, {
      filename: 'test-audio.wav',
      contentType: 'audio/wav'
    });
    
    // Add other required fields
    console.log('Appending form fields:');
    console.log('  - engine: sarvam');
    console.log('  - languageType: Indian');
    
    formData.append('engine', 'sarvam');
    formData.append('languageType', 'Indian');
    
    console.log('Form data headers:', formData.getHeaders());
    
    // Convert form data to string for debugging (be careful with large files)
    console.log('Sending request to STT endpoint...');
    
    // Send the request
    const response = await axios.post('http://localhost:5000/api/stt/transcribe', formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4ZjRmYjEzMTAzZDkxOWVjNWIzMmMyZCIsImlhdCI6MTc2MDg4NTUyMywiZXhwIjoxNzYzNDc3NTIzfQ.omADt3raeO-ErBh7CZ6_nrxgwPKt86ZZ77t6quymk2M'
      },
      timeout: 30000
    });
    
    console.log('Success! Response:', response.data);
  } catch (error) {
    console.error('Error testing STT endpoint:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
      console.error('Data:', error.response.data);
    } else if (error.request) {
      console.error('No response received. Request details:', error.request);
      console.error('Message:', error.message);
    } else {
      console.error('Error message:', error.message);
    }
  }
}

// Run the debug test
debugSTTEndpoint();