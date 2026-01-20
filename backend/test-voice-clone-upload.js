const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

(async () => {
  try {
    const filePath = path.join(__dirname, '..', 'test-file.txt'); // replace with actual audio file
    const form = new FormData();
    form.append('audio', fs.createReadStream(filePath));
    form.append('custom_name', 'test-clone');

    const resp = await axios.post('http://localhost:5000/api/voice-cloning/clone', form, {
      headers: {
        ...form.getHeaders(),
        Authorization: 'Bearer YOUR_TOKEN'
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity
    });

    console.log('Response status:', resp.status);
    console.log('Body:', resp.data);
  } catch (err) {
    if (err.response) {
      console.error('Server responded with', err.response.status, err.response.data);
    } else {
      console.error('Request error', err.message);
    }
  }
})();
