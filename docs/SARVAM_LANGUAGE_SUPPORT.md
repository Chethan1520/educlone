# Sarvam Language Support

This document outlines the language support for the Sarvam TTS integration in our application.

## Supported Indian Languages

Sarvam's Bulbul v2 model supports 11 Indian languages. The `target_language_code` parameter is required and must be specified using a valid BCP-47 language code.

### Language Codes

| Language    | Code    | Status     |
|-------------|---------|------------|
| English     | `en-IN` | ✅ Supported |
| Hindi       | `hi-IN` | ✅ Supported |
| Bengali     | `bn-IN` | ✅ Supported |
| Tamil       | `ta-IN` | ✅ Supported |
| Telugu      | `te-IN` | ✅ Supported |
| Kannada     | `kn-IN` | ✅ Supported |
| Malayalam   | `ml-IN` | ✅ Supported |
| Marathi     | `mr-IN` | ✅ Supported |
| Gujarati    | `gu-IN` | ✅ Supported |
| Punjabi     | `pa-IN` | ✅ Supported |
| Odia        | `od-IN` | ✅ Supported |

### Implementation Details

The language codes are validated both on the frontend and backend:

1. **Frontend Validation**: The TTS panel validates that the selected language is supported before making API requests.
2. **Backend Validation**: Both the REST and Streaming APIs validate the language code before sending requests to Sarvam.

### Voice Mapping

All 11 languages support the same 7 voices:
- Anushka
- Manisha
- Vidya
- Arya
- Abhilash
- Karun
- Hitesh

### API Usage

When making requests to the Sarvam API, always specify the `target_language_code` parameter:

```javascript
// REST API example
const requestBody = {
  text: "Your text here",
  target_language_code: "hi-IN", // Required parameter
  speaker: "anushka",
  model: "bulbul:v2"
};

// Streaming API example
const config = {
  target_language_code: "ta-IN", // Required parameter
  speaker: "manisha"
};
```

### Error Handling

If an unsupported language code is provided, the API will return a 400 error with a message indicating the supported languages.

### Testing

To test the language support, you can run the test script:
```bash
node backend/test-sarvam-language.js
```

This script will test all 11 supported languages with sample text in each language.