const { createWorker } = require('tesseract.js');

class VisionService {
    constructor() {
        // Tesseract doesn't need an API key or base URL
    }

    /**
     * Extract text from an image buffer using Tesseract.js
     * @param {Buffer} imageBuffer - The image file buffer
     * @param {string} mimeType - The MIME type of the image (unused by Tesseract but kept for interface consistency)
     * @returns {Promise<string>} - Extracted text
     */
    async extractTextFromImage(imageBuffer, mimeType) {
        let worker = null;
        try {
            console.log(`Starting Tesseract.js OCR processing...`);

            worker = await createWorker('eng');

            const ret = await worker.recognize(imageBuffer);
            const text = ret.data.text;

            await worker.terminate();

            if (!text || text.trim().length === 0) {
                console.log('Tesseract found no text.');
                return '';
            }

            console.log(`Tesseract extracted ${text.length} characters.`);
            return text;

        } catch (error) {
            console.error('Tesseract OCR error:', error);
            if (worker) {
                try {
                    await worker.terminate();
                } catch (e) {
                    // Ignore termination errors
                }
            }
            throw new Error(`OCR Failed: ${error.message}`);
        }
    }
}

module.exports = new VisionService();
