const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const visionService = require('./services/visionService');

async function testVisionOCR() {
    try {
        console.log('Testing Tesseract.js OCR...');

        // Tesseract.js doesn't require an API key
        console.log('Service initialized (Local OCR)');

        console.log('\nTo fully test, please run this script with an image file path as an argument:');
        console.log('node test-vision-ocr.js path/to/image.jpg');

        const imagePath = process.argv[2];
        if (imagePath) {
            if (fs.existsSync(imagePath)) {
                console.log(`\nProcessing image: ${imagePath}`);
                const imageBuffer = fs.readFileSync(imagePath);
                const mimeType = 'image/' + path.extname(imagePath).substring(1).replace('jpg', 'jpeg');

                const text = await visionService.extractTextFromImage(imageBuffer, mimeType);
                console.log('\n--- Extracted Text ---');
                console.log(text);
                console.log('----------------------');
            } else {
                console.error(`\nFile not found: ${imagePath}`);
            }
        }

    } catch (error) {
        console.error('Test failed:', error.message);
    }
}

testVisionOCR();
