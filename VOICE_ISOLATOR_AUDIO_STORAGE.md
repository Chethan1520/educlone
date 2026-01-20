# Voice Isolator Audio Storage Setup

This document explains how audio file storage is implemented for the voice isolator feature, similar to the TTS and voice cloning features but without history tracking.

## Storage Structure

The audio files are stored in the `voice_clips` directory with the following structure:

```
voice_clips/
├── users/
│   └── [user_id]/
│       ├── [timestamp]_tts_[description].mp3
│       └── ...
└── trash/
    └── [user_id]/
        ├── [timestamp]_tts_[description].mp3
        └── ...
```

## Implementation Details

### 1. File Storage Service

The voice isolator uses the same [audioStorageService.js](file:///C:/Users/91869/Downloads/bolt/project/backend/services/audioStorageService.js) as TTS and voice cloning features:

- Files are saved using the [saveAudioFile](file:///C:/Users/91869/Downloads/bolt/project/backend/services/audioStorageService.js#L92-L144) function
- Each user has their own directory under `voice_clips/users/[user_id]`
- Files are named with timestamps and descriptive text
- Deleted files are moved to the trash directory instead of being permanently deleted

### 2. Voice Isolator Route

In [voiceIsolator.js](file:///C:/Users/91869/Downloads/bolt/project/backend/routes/voiceIsolator.js) route:

1. Audio files are received via multipart/form-data upload
2. The ElevenLabs voice isolation API is called to process the audio
3. The isolated audio is saved using [saveAudioFile](file:///C:/Users/91869/Downloads/bolt/project/backend/services/audioStorageService.js#L92-L144) with:
   - User ID for directory organization
   - Audio buffer from the API response
   - Custom filename if provided (defaults to "Isolated Voice")
   - Language set to "isolated"
   - Simple text description since no actual text is generated

### 3. Key Differences from TTS/Voice Cloning

Unlike TTS and voice cloning, the voice isolator does not store history because:

- No text content is generated or processed
- The feature focuses purely on audio processing
- History tracking is not needed for isolated voice files

## File Naming Convention

Files are named using the pattern:
```
[timestap]_[type]_[description].mp3
```

For voice isolator files:
```
1760892241351_tts_Voice_isolated_from_filename.mp3
```

## Testing

To test the voice isolator audio storage:

1. Use the existing test files like [test-audio.wav](file:///C:/Users/91869/Downloads/bolt/project/test-audio.wav)
2. Make a POST request to `/api/voice-isolator/isolate` with:
   - Audio file in the `audio` field
   - Optional `filename` field for custom naming
   - Valid authentication token
3. Check the `voice_clips/users/[user_id]` directory for the saved file

## Verification Scripts

- [check-audio-storage.cjs](file:///C:/Users/91869/Downloads/bolt/project/check-audio-storage.cjs) - Lists all stored audio files
- [test-voice-isolator-storage.js](file:///C:/Users/91869/Downloads/bolt/project/test-voice-isolator-storage.js) - Tests the voice isolator endpoint

The system is fully functional and stores isolated voice files in the same way as other audio features, but without the history tracking component.