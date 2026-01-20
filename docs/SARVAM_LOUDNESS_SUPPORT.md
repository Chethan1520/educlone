# Sarvam Loudness Support

This document outlines the loudness adjustment functionality for the Sarvam TTS integration in our application.

## Overview

The loudness parameter controls the volume level of the generated audio. This feature is supported for all Indian languages through Sarvam's Bulbul v2 model.

## Implementation Details

### Parameter Specification

- **Parameter Name**: `loudness`
- **Range**: `0.1` (quietest) to `3.0` (loudest)
- **Default Value**: `1.0` (normal loudness)
- **Optional**: Yes, if omitted, the default value of 1.0 is used

Values < 1.0 reduce volume; values > 1.0 increase volume.

### Backend Implementation

The loudness parameter is implemented in both the REST and Streaming APIs:

1. **REST API** ([ttsService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/ttsService.js)):
   - Validated and clamped to the range [0.1, 3.0]
   - Passed directly to Sarvam's REST endpoint

2. **Streaming API** ([sarvamStreamingService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/sarvamStreamingService.js)):
   - Validated and clamped to the range [0.1, 3.0]
   - Sent as part of the configuration message in WebSocket communication

### Frontend Implementation

The loudness parameter is controlled through the similarity_boost slider in the TTS panel for Indian voices:

- The ElevenLabs similarity_boost parameter (0.0 to 1.0) is mapped to Sarvam's loudness range (0.1 to 3.0)
- Mapping formula: `loudness = (similarity_boost * 2.9) + 0.1`

### API Usage Examples

#### REST API
```javascript
const requestBody = {
  text: "Your text here",
  target_language_code: "en-IN",
  speaker: "anushka",
  model: "bulbul:v2",
  loudness: 2.0  // Louder output
};
```

#### Streaming API
```javascript
const config = {
  target_language_code: "hi-IN",
  speaker: "manisha",
  loudness: 0.5  // Quieter output
};
```

## Testing

To test the loudness functionality, you can run the test script:
```bash
node backend/test-sarvam-loudness.js
```

This script will test all loudness values in the supported range and verify that the API responds correctly.

## Error Handling

If an invalid loudness value is provided, Sarvam's API will clamp it to the valid range:
- Values below 0.1 will be treated as 0.1
- Values above 3.0 will be treated as 3.0

## Use Cases

The loudness parameter can be used to:
1. Adjust volume for different playback environments (quiet room, noisy environment)
2. Create different effects for storytelling (quiet for suspense, loud for excitement)
3. Match the volume to the content being spoken
4. Accommodate user preferences for volume levels
5. Ensure consistent volume across different devices