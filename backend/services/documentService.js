const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const visionService = require('./visionService');

class DocumentService {
  /**
   * Extract text from uploaded document based on file type
   * @param {Buffer} fileBuffer - The file buffer
   * @param {string} mimetype - The MIME type of the file
   * @param {string} filename - The original filename
   * @returns {Promise<string>} - Extracted text content
   */
  async extractText(fileBuffer, mimetype, filename) {
    try {
      console.log('Document extraction - File:', filename, 'Type:', mimetype, 'Buffer length:', fileBuffer ? fileBuffer.length : 'undefined');

      const fileExtension = filename.toLowerCase().split('.').pop();

      // Check for image types first
      if (mimetype.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(fileExtension)) {
        console.log('Detected image file, using Google Vision API for OCR...');
        return await visionService.extractTextFromImage(fileBuffer, mimetype);
      }

      switch (true) {
        case mimetype === 'text/plain' || fileExtension === 'txt':
          return fileBuffer.toString('utf8');

        case mimetype === 'application/pdf' || fileExtension === 'pdf':
          return await this.extractFromPDF(fileBuffer);

        case mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || fileExtension === 'docx':
          return await this.extractFromDocx(fileBuffer);

        case mimetype === 'application/msword' || fileExtension === 'doc':
          // Note: For .doc files, you might need additional libraries like 'antiword' or 'node-word-extractor'
          // For now, we'll provide a helpful error message
          throw new Error('Legacy .doc files are not supported. Please convert to .docx format.');

        default:
          throw new Error(`Unsupported file format: ${mimetype || fileExtension}`);
      }
    } catch (error) {
      console.error('Error extracting text from document:', error);
      throw new Error(`Failed to extract text: ${error.message}`);
    }
  }

  /**
   * Extract text from PDF buffer
   * @param {Buffer} pdfBuffer - PDF file buffer
   * @returns {Promise<string>} - Extracted text
   */
  async extractFromPDF(pdfBuffer) {
    try {
      // Debug buffer information
      console.log('PDF buffer type:', typeof pdfBuffer);
      console.log('PDF buffer length:', pdfBuffer ? pdfBuffer.length : 'undefined');
      console.log('PDF buffer is Buffer:', Buffer.isBuffer(pdfBuffer));

      // Ensure we have a valid buffer
      if (!pdfBuffer) {
        throw new Error('PDF buffer is null or undefined');
      }

      if (!Buffer.isBuffer(pdfBuffer)) {
        throw new Error('Invalid PDF buffer type. Expected Buffer.');
      }

      if (pdfBuffer.length === 0) {
        throw new Error('PDF buffer is empty');
      }

      // Verify PDF header
      const pdfHeader = pdfBuffer.slice(0, 5).toString();
      console.log('PDF header:', pdfHeader);

      if (!pdfHeader.startsWith('%PDF')) {
        throw new Error('Invalid PDF file: missing PDF header');
      }

      const data = await pdfParse(pdfBuffer);
      const text = data.text.trim();

      if (!text) {
        // If no text found in PDF, it might be an image-based PDF
        // We could try to convert pages to images and use Gemini, but for now let's suggest uploading images directly
        // Or we could try sending the PDF to Gemini if it supports it (Gemini 1.5 Pro does, Flash might not directly via API without upload)
        // For now, let's keep it simple and throw a specific error
        throw new Error('No text content found in PDF. If this is a scanned document, please upload the pages as images (JPG/PNG) for OCR processing.');
      }

      return text;
    } catch (error) {
      console.error('PDF parsing error:', error);
      throw new Error(`Failed to parse PDF: ${error.message}`);
    }
  }

  /**
   * Extract text from DOCX buffer
   * @param {Buffer} docxBuffer - DOCX file buffer
   * @returns {Promise<string>} - Extracted text
   */
  async extractFromDocx(docxBuffer) {
    try {
      const result = await mammoth.extractRawText({ buffer: docxBuffer });
      const text = result.value.trim();

      if (!text) {
        throw new Error('No text content found in the Word document.');
      }

      // Log any conversion warnings
      if (result.messages && result.messages.length > 0) {
        console.warn('DOCX conversion warnings:', result.messages);
      }

      return text;
    } catch (error) {
      console.error('DOCX parsing error:', error);
      throw new Error(`Failed to parse Word document: ${error.message}`);
    }
  }

  /**
   * Validate file size and type
   * @param {Object} file - File object with size, mimetype, and name
   * @param {number} maxSizeInMB - Maximum file size in MB (default: 10MB)
   * @returns {Object} - Validation result
   */
  validateFile(file, maxSizeInMB = 10) {
    const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
    const allowedTypes = [
      'text/plain',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      // Image types
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/heic',
      'image/heif'
    ];
    const allowedExtensions = ['txt', 'pdf', 'docx', 'doc', 'jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'];

    // Check file size
    if (file.size > maxSizeInBytes) {
      return {
        valid: false,
        error: `File size too large. Maximum allowed size is ${maxSizeInMB}MB.`
      };
    }

    // Check file type
    const fileExtension = file.name.toLowerCase().split('.').pop();
    const isValidType = allowedTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension);

    if (!isValidType) {
      return {
        valid: false,
        error: 'Unsupported file format. Please upload .txt, .pdf, .docx, or image files (.jpg, .png, .webp).'
      };
    }

    return { valid: true };
  }

  /**
   * Clean and prepare text for TTS
   * @param {string} text - Raw extracted text
   * @returns {string} - Cleaned text suitable for TTS
   */
  cleanTextForTTS(text) {
    console.log('Cleaning text, original length:', text.length);
    console.log('Original text (first 200 chars):', JSON.stringify(text.substring(0, 200)));

    if (!text || text.length === 0) {
      return '';
    }

    // More conservative approach - only do essential cleaning
    let cleaned = text
      // Remove excessive whitespace but preserve single spaces
      .replace(/\s+/g, ' ')
      // Remove only null bytes and other critical control characters
      .replace(/\x00/g, '')
      // Trim leading/trailing whitespace
      .trim();

    console.log('After cleaning, length:', cleaned.length);
    console.log('Cleaned text (first 200 chars):', JSON.stringify(cleaned.substring(0, 200)));

    // If the text was significantly shortened, log a warning but don't truncate
    if (text.length > 100 && cleaned.length < text.length * 0.5) {
      console.warn('Warning: Text was significantly shortened during cleaning, but returning cleaned version');
      console.warn('Original length:', text.length, 'Cleaned length:', cleaned.length);
    }

    return cleaned;
  }
}

module.exports = new DocumentService();