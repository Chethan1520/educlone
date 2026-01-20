# Sarvam Preprocessing Support

This document outlines the text preprocessing functionality for the Sarvam TTS integration in our application.

## Overview

The `enable_preprocessing` parameter improves pronunciation of numbers, dates, currencies, and mixed-language text. This feature is supported for all Indian languages through Sarvam's Bulbul v2 model.

## Implementation Details

### Parameter Specification

- **Parameter Name**: `enable_preprocessing`
- **Values**: `true` (enabled) or `false` (disabled)
- **Default Value**: `false` (no preprocessing)
- **Optional**: Yes, if omitted, the default value of false is used

When enabled, the preprocessing feature:
- Expands numbers (e.g., "Rs. 1,00,000" → "rupees one lakh")
- Reads dates naturally (e.g., "25th December, 2024" → "twenty-fifth December two thousand twenty-four")
- Handles abbreviations and symbols correctly

### Backend Implementation

The preprocessing parameter is implemented in both the REST and Streaming APIs:

1. **REST API** ([ttsService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/ttsService.js)):
   - Default value set to `false` per Sarvam documentation
   - Passed directly to Sarvam's REST endpoint

2. **Streaming API** ([sarvamStreamingService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/sarvamStreamingService.js)):
   - Default value set to `false` per Sarvam documentation
   - Sent as part of the configuration message in WebSocket communication

### Frontend Implementation

The preprocessing parameter is controlled through the use_speaker_boost checkbox in the TTS panel for Indian voices:

- The ElevenLabs use_speaker_boost parameter is mapped to Sarvam's enable_preprocessing
- When checked, preprocessing is enabled; when unchecked, it's disabled

### API Usage Examples

#### REST API
```javascript
const requestBody = {
  text: "Welcome to Sarvam AI! Today is 25th December, 2024.",
  target_language_code: "en-IN",
  speaker: "anushka",
  model: "bulbul:v2",
  enable_preprocessing: true  // Enable smart text normalization
};
```

#### Streaming API
```javascript
const config = {
  target_language_code: "hi-IN",
  speaker: "manisha",
  enable_preprocessing: true  // Enable smart text normalization
};
```

## Testing

To test the preprocessing functionality, you can run the test script:
```bash
node backend/test-sarvam-preprocessing.js
```

This script will test both enabled and disabled preprocessing states to verify that the API responds correctly.

## Use Cases

The preprocessing parameter can be used to:
1. Improve pronunciation of complex text with numbers, dates, and currencies
2. Handle mixed-language content more effectively
3. Ensure proper reading of technical or specialized content
4. Accommodate user preferences for text processing
5. Enhance the naturalness of speech output for specific content types