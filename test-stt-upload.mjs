import fs from 'fs';
import path from 'path';
import axios from 'axios';
import FormData from 'form-data';

// Simple test script to verify STT endpoint with proper file upload
async function testSTTEndpoint() {
  try {
    // Check if we have an audio file to test with
    const audioFilePath = path.join(process.cwd(), 'test-audio.wav'); // Change this to your actual audio file
    
    if (!fs.existsSync(audioFilePath)) {
      console.log('Test audio file not found. Please provide an audio file for testing.');
      console.log('You can create a simple test file or use an existing one.');
      return;
    }
    
    // Read the audio file
    const audioBuffer = fs.readFileSync(audioFilePath);
    console.log(`Audio file loaded: ${audioFilePath}`);
    console.log(`File size: ${audioBuffer.length} bytes`);
    
    // Create FormData
    const formData = new FormData();
    
    // Append the audio file (must use field name 'audio' as expected by the endpoint)
    formData.append('audio', audioBuffer, {
      filename: 'test-audio.wav',
      contentType: 'audio/wav'
    });
    
    // Add other required fields
    formData.append('engine', 'sarvam');
    formData.append('languageType', 'Indian');
    
    console.log('Sending request to STT endpoint...');
    
    // Log the form data details
    console.log('Form data headers:', formData.getHeaders());
    
    // Send the request
    const response = await axios.post('http://localhost:5000/api/stt/transcribe', formData, {
      headers: {
        ...formData.getHeaders(),
        // Add authorization header if needed
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4ZjRmYjEzMTAzZDkxOWVjNWIzMmMyZCIsImlhdCI6MTc2MDg4NTUyMywiZXhwIjoxNzYzNDc3NTIzfQ.omADt3raeO-ErBh7CZ6_nrxgwPKt86ZZ77t6quymk2M'
      },
      // Add timeout for debugging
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

// Run the test
testSTTEndpoint();