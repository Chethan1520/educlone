# Sarvam Pitch Support

This document outlines the pitch adjustment functionality for the Sarvam TTS integration in our application.

## Overview

The pitch parameter controls the tone of the synthesized speech by making the voice deeper or sharper. This feature is supported for all Indian languages through Sarvam's Bulbul v2 model.

## Implementation Details

### Parameter Specification

- **Parameter Name**: `pitch`
- **Range**: `-0.75` (deeper voice) to `0.75` (sharper voice)
- **Default Value**: `0.0` (neutral pitch)
- **Optional**: Yes, if omitted, the default value of 0.0 is used

### Backend Implementation

The pitch parameter is implemented in both the REST and Streaming APIs:

1. **REST API** ([ttsService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/ttsService.js)):
   - Validated and clamped to the range [-0.75, 0.75]
   - Passed directly to Sarvam's REST endpoint

2. **Streaming API** ([sarvamStreamingService.js](file:///c:/Users/91869/Downloads/bolt/project/backend/services/sarvamStreamingService.js)):
   - Validated and clamped to the range [-0.75, 0.75]
   - Sent as part of the configuration message in WebSocket communication

### Frontend Implementation

The pitch parameter is controlled through the stability slider in the TTS panel for Indian voices:

- The ElevenLabs stability parameter (0.0 to 1.0) is mapped to Sarvam's pitch range (-0.75 to 0.75)
- Mapping formula: `pitch = (stability * 1.5) - 0.75`

### API Usage Examples

#### REST API
```javascript
const requestBody = {
  text: "Your text here",
  target_language_code: "en-IN",
  speaker: "anushka",
  model: "bulbul:v2",
  pitch: 0.5  // Sharper tone
};
```

#### Streaming API
```javascript
const config = {
  target_language_code: "hi-IN",
  speaker: "manisha",
  pitch: -0.3  // Deeper tone
};
```

## Testing

To test the pitch functionality, you can run the test script:
```bash
node backend/test-sarvam-pitch.js
```

This script will test all pitch values in the supported range and verify that the API responds correctly.

## Error Handling

If an invalid pitch value is provided, Sarvam's API will clamp it to the valid range:
- Values below -0.75 will be treated as -0.75
- Values above 0.75 will be treated as 0.75

## Use Cases

The pitch parameter can be used to:
1. Make voices sound more natural by adjusting tone
2. Create different character voices for storytelling
3. Match the tone to the content being spoken
4. Accommodate user preferences for voice characteristics