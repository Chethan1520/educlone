require('dotenv').config();

if (process.env.GEMINI_API_KEY) {
    console.log('GEMINI_API_KEY is set.');
    // Check if it looks valid (starts with AIza or similar, though Gemini keys might differ, usually they are long strings)
    if (process.env.GEMINI_API_KEY.length > 20) {
        console.log('GEMINI_API_KEY format looks valid.');
    } else {
        console.log('GEMINI_API_KEY seems too short.');
    }
} else {
    console.log('GEMINI_API_KEY is NOT set.');
}
