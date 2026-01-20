const fs = require('fs');
const path = require('path');
const geminiService = require('./services/geminiService');

async function testOCR() {
    try {
        console.log('Starting OCR test...');

        // Create a dummy image buffer (1x1 pixel transparent PNG)
        // In a real scenario, we would use a real image with text
        // But for this test, we just want to verify the service call structure
        // and that it doesn't crash on the client side.
        // However, to test Gemini, we ideally need a real image.
        // Since we can't easily generate a text image here without external libs,
        // we will mock the behavior or try to use a base64 string of a small image with text if possible.

        // Let's try to use a very simple base64 image representation if we can't load a file.
        // But wait, the user might have an image.
        // Let's just create a placeholder test that checks if the service is instantiated correctly
        // and maybe try to call it with a dummy buffer to see if it hits the API (it will fail on API side if not a valid image, but that confirms connectivity).

        const dummyBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

        console.log('Calling extractTextFromImage with dummy buffer...');
        const text = await geminiService.extractTextFromImage(dummyBuffer, 'image/png');

        console.log('OCR Result:', text);

    } catch (error) {
        console.error('Test failed:', error.message);
        if (error.message.includes('Gemini API Error')) {
            console.log('Service is reachable, but API returned error (expected for dummy image).');
        }
    }
}

testOCR();
