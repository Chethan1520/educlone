# Sarvam Pace Support

This document outlines the pace adjustment functionality for the Sarvam TTS integration in our application.

## Overview

The pace parameter controls the speed at which the speech is delivered. This feature is supported for all Indian languages through Sarvam's Bulbul v2 model.

## Implementation Details

### Parameter Specification

- **Parameter Name**: `pace`
- **Range**: `0.3` (slowest) to `3.0` (fastest)
- **Default Value**: `1.0` (normal speed)
- **Optional**: Yes, if omitted, the default value of 1.0 is used

Values < 1.0 slow the speech down; values > 1.0 speed it up.

### Backend Implementation

The pace parameter is implemented in both the REST and Streaming APIs:

1. **REST API** ([ttsService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/ttsService.js)):
   - Validated and clamped to the range [0.3, 3.0]
   - Passed directly to Sarvam's REST endpoint
   - For ElevenLabs voices, mapped from Sarvam's range to ElevenLabs' range (0.5 to 2.0)

2. **Streaming API** ([sarvamStreamingService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/sarvamStreamingService.js)):
   - Validated and clamped to the range [0.3, 3.0]
   - Sent as part of the configuration message in WebSocket communication

### Frontend Implementation

The pace parameter is controlled through the speed slider in the TTS panel for both Indian and international voices:

- For Indian voices, the ElevenLabs speed parameter is passed directly as the pace value
- For international voices, the ElevenLabs speed parameter is used directly

### API Usage Examples

#### REST API
```javascript
const requestBody = {
  text: "Your text here",
  target_language_code: "en-IN",
  speaker: "anushka",
  model: "bulbul:v2",
  pace: 1.5  // Faster speech
};
```

#### Streaming API
```javascript
const config = {
  target_language_code: "hi-IN",
  speaker: "manisha",
  pace: 0.8  // Slower speech
};
```

## Testing

To test the pace functionality, you can run the test script:
```bash
node backend/test-sarvam-pace.js
```

This script will test all pace values in the supported range and verify that the API responds correctly.

## Error Handling

If an invalid pace value is provided, Sarvam's API will clamp it to the valid range:
- Values below 0.3 will be treated as 0.3
- Values above 3.0 will be treated as 3.0

## Use Cases

The pace parameter can be used to:
1. Adjust speech speed for different audiences (children, elderly, language learners)
2. Create different effects for storytelling (slow for dramatic moments, fast for excitement)
3. Match the pace to the content being spoken
4. Accommodate user preferences for speech speed