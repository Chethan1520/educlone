const axios = require('axios');
require('dotenv').config();

class GeminiService {
  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY;
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
    this.model = 'gemini-2.5-flash'; // Using the latest flash model for speed and cost
  }

  /**
   * Extract text from an image buffer using Gemini Vision
   * @param {Buffer} imageBuffer - The image file buffer
   * @param {string} mimeType - The MIME type of the image (e.g., 'image/jpeg')
   * @returns {Promise<string>} - Extracted text
   */
  async extractTextFromImage(imageBuffer, mimeType) {
    try {
      if (!this.apiKey) {
        throw new Error('GEMINI_API_KEY is not configured');
      }

      // Convert buffer to base64
      const base64Image = imageBuffer.toString('base64');

      const url = `${this.baseUrl}/${this.model}:generateContent?key=${this.apiKey}`;
      
      const payload = {
        contents: [
          {
            parts: [
              { 
                text: "Extract all readable text from this image. Return ONLY the extracted text, preserving the layout where possible. If there is no text, return 'No text found'." 
              },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Image
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1, // Low temperature for more deterministic output
          maxOutputTokens: 2048
        }
      };

      console.log(`Sending request to Gemini (${this.model}) for text extraction...`);
      
      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 60000 // 60 seconds timeout for image processing
      });

      if (response.data && 
          response.data.candidates && 
          response.data.candidates.length > 0 && 
          response.data.candidates[0].content && 
          response.data.candidates[0].content.parts && 
          response.data.candidates[0].content.parts.length > 0) {
        
        const extractedText = response.data.candidates[0].content.parts[0].text;
        return extractedText.trim();
      } else {
        console.warn('Gemini response structure unexpected:', JSON.stringify(response.data));
        return '';
      }

    } catch (error) {
      console.error('Gemini text extraction error:', error.message);
      if (error.response) {
        console.error('Gemini API error details:', JSON.stringify(error.response.data));
        throw new Error(`Gemini API Error: ${error.response.data.error?.message || error.message}`);
      }
      throw error;
    }
  }
}

module.exports = new GeminiService();
