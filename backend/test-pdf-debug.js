const express = require('express');
const fileUpload = require('express-fileupload');
const documentService = require('./services/documentService');
const fs = require('fs');
const path = require('path');

// Create a simple test server to test PDF parsing
const app = express();

app.use(fileUpload({
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
  useTempFiles: true,
  tempFileDir: require('os').tmpdir(),
  debug: true
}));

app.post('/test-pdf', async (req, res) => {
  try {
    console.log('=== PDF TEST DEBUGGING ===');
    console.log('Files received:', req.files ? Object.keys(req.files) : 'None');
    
    if (!req.files || !req.files.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const file = req.files.file;
    console.log('File object keys:', Object.keys(file));
    console.log('File details:', {
      name: file.name,
      size: file.size,
      mimetype: file.mimetype,
      tempFilePath: file.tempFilePath,
      md5: file.md5,
      data: file.data ? {
        type: typeof file.data,
        length: file.data.length,
        isBuffer: Buffer.isBuffer(file.data),
        firstBytes: file.data.slice(0, 10)
      } : 'No data property'
    });
    
    // Test if tempFilePath exists and read from it
    if (file.tempFilePath && fs.existsSync(file.tempFilePath)) {
      console.log('Reading from temp file:', file.tempFilePath);
      const tempFileBuffer = fs.readFileSync(file.tempFilePath);
      console.log('Temp file buffer:', {
        length: tempFileBuffer.length,
        isBuffer: Buffer.isBuffer(tempFileBuffer),
        firstBytes: tempFileBuffer.slice(0, 10)
      });
      
      try {
        const extractedText = await documentService.extractText(tempFileBuffer, file.mimetype, file.name);
        console.log('Successfully extracted text length:', extractedText.length);
        return res.json({
          success: true,
          textLength: extractedText.length,
          preview: extractedText.substring(0, 500)
        });
      } catch (error) {
        console.error('Error with temp file method:', error);
      }
    }
    
    // Test with file.data
    if (file.data) {
      try {
        const extractedText = await documentService.extractText(file.data, file.mimetype, file.name);
        console.log('Successfully extracted text from file.data, length:', extractedText.length);
        return res.json({
          success: true,
          method: 'file.data',
          textLength: extractedText.length,
          preview: extractedText.substring(0, 500)
        });
      } catch (error) {
        console.error('Error with file.data method:', error);
      }
    }
    
    return res.status(500).json({ error: 'Failed to extract text with any method' });
    
  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(3001, () => {
  console.log('PDF test server running on port 3001');
  console.log('Send POST request to http://localhost:3001/test-pdf with a PDF file');
});