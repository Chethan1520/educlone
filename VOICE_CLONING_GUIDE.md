# Voice Cloning with ElevenLabs - Implementation Guide

This guide explains how to use the voice cloning functionality implemented with ElevenLabs API in the EduClone platform.

## Prerequisites

1. ElevenLabs API key
2. Running backend server on localhost:5000
3. Running frontend application
4. ffmpeg installed on the system for video processing

## Implementation Details

### Backend Implementation

The voice cloning functionality has been implemented using the official ElevenLabs JavaScript SDK:

1. **Dependencies**: 
   - `@elevenlabs/elevenlabs-js` - Official ElevenLabs SDK
   - `dotenv` - For environment variable management
   - `fluent-ffmpeg` - For video-to-audio extraction and audio analysis
   - `mongoose` - For MongoDB integration

2. **Service Layer** (`backend/services/voiceCloningService.js`):
   - `cloneVoice()` - Creates a voice clone using ElevenLabs Instant Voice Cloning API
   - `generateWithClonedVoice()` - Generates speech using a cloned voice
   - `extractAudioFromVideo()` - Extracts audio from video files and converts to required format
   - `getAudioDuration()` - Analyzes audio duration before cloning
   - `getUserClonedVoices()` - Retrieves all cloned voices for a user
   - `renameClonedVoice()` - Renames a cloned voice for UI display purposes

3. **Audio Storage Service** (`backend/services/audioStorageService.js`):
   - `saveAudioFile()` - Saves generated audio files to per-user local storage
   - `getUserAudioFiles()` - Retrieves all active audio files for a user
   - `deleteAudioFile()` - Soft-deletes audio files (moves to trash)
   - `getAudioFileStream()` - Streams audio files for playback
   - `getAudioFileBuffer()` - Gets audio files for download

4. **Data Model** (`backend/models/User.js`):
   - Extended User schema with `clonedVoices` array
   - Each cloned voice stores:
     - `voiceId` - Original ElevenLabs voice ID (used for API calls)
     - `name` - Original voice name from ElevenLabs
     - `uiName` - Custom name for UI display (can be renamed by user)
     - `description` - Voice description
     - `dateCreated` - When the voice was cloned
     - `originalName` - Name of the original audio/video file
     - `cloningDate` - Timestamp of cloning operation

5. **Route Layer**:
   - `backend/routes/voiceCloning.js` - Voice cloning endpoints
   - `backend/routes/tts.js` - TTS endpoints with audio storage integration
   - `backend/routes/audio.js` - Audio file management endpoints

### Frontend Implementation

1. **Voice Cloning Panel** (`src/components/Features/VoiceCloningPanel.tsx`):
   - Allows users to upload voice samples (audio or video)
   - Provides controls for voice generation parameters
   - Displays generated audio with playback controls
   - Allows custom naming of cloned voices
   - Shows best practices for voice cloning
   - Displays error messages for audio duration issues

2. **Voice Cloning TTS Panel** (`src/components/Features/VoiceCloningTTSPanel.tsx`):
   - Dedicated panel for generating speech with cloned voices
   - Lists only cloned voices (no default ElevenLabs voices)
   - Allows renaming voices for UI display (without changing ElevenLabs ID)
   - Reuses international language dropdown from TTS page
   - Includes playback speed control identical to TTS page
   - Provides playback and download options identical to TTS page

3. **Cloned Voices Panel** (`src/components/Features/ClonedVoicesPanel.tsx`):
   - Dedicated panel for managing cloned voices
   - Lists all cloned voices with metadata
   - Allows renaming voices for UI display (without changing ElevenLabs ID)
   - Includes test functionality to generate speech with cloned voices

4. **Audio File Manager** (`src/components/Features/AudioFileManager.tsx`):
   - Dedicated panel for managing all generated audio files
   - Shows both TTS and cloned voice audio files
   - Provides playback, download, and delete functionality
   - Implements soft-delete with trash folder support

5. **TTS Panel** (`src/components/Features/TTSPanel.tsx`):
   - Updated to include cloned voices in the voice selection dropdown
   - Cloned voices appear at the top of the list for easy access
   - Uses original ElevenLabs voice IDs for generation while displaying custom names

6. **Navigation** (`src/components/Layout/Navigation.tsx`):
   - Added "Cloned Voice TTS" link for the new dedicated panel
   - Added "My Cloned Voices" link to access the management panel
   - Added "Audio Files" link to access the audio file manager

## How to Use the Voice Cloning Feature

### 1. Environment Setup

Ensure your `.env` file in the backend directory contains your ElevenLabs API key:

```
ELEVENLABS_API_KEY=your_actual_api_key_here
```

### 2. Install ffmpeg

For video processing, you need to have ffmpeg installed on your system:

**Windows:**
1. Download ffmpeg from https://ffmpeg.org/download.html
2. Extract and add the `bin` directory to your system PATH

**macOS:**
```bash
brew install ffmpeg
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install ffmpeg
```

### 3. Start the Servers

1. Start the backend server:
   ```bash
   cd project/backend
   npm run dev
   ```

2. Start the frontend application:
   ```bash
   cd project
   npm run dev
   ```

## Voice Cloning Process

### Uploading Voice Samples

1. Navigate to the "Voice Cloning" panel in the application
2. Optionally provide a custom name for your cloned voice
3. Upload an audio or video file containing the voice sample you want to clone
4. Supported formats:
   - Audio: MP3, WAV, OGG
   - Video: MP4, AVI, MOV, MKV, WMV, FLV, WEBM

### Audio Duration Requirements

The system validates audio duration before sending it to ElevenLabs to conserve API credits and ensure quality results:

- **Minimum Duration**: 60 seconds required
- **Recommended Duration**: 60-120 seconds for best results
- **Longer Files**: Also acceptable

If your audio is shorter than the minimum duration, you'll receive an error message and the cloning process will be aborted before consuming any API credits.

### Best Practices for Voice Cloning

For optimal results, follow these best practices:
- Use 1-2 minutes of clear audio
- Maintain consistent tone and quality
- Avoid background noise or reverb
- Speak naturally, not too fast or slow

### Video-to-Audio Extraction

The system now supports uploading video files for voice cloning. When a video file is uploaded:

1. The system automatically detects video files by their extension
2. Extracts the audio track using ffmpeg
3. Converts the audio to the required format:
   - Format: MP3
   - Bitrate: 128 kbps
   - Frequency: 16 kHz
   - Channels: Mono
4. Analyzes the audio duration to ensure it meets requirements
5. Processes the extracted audio for voice cloning
6. Automatically cleans up temporary files after processing

This feature allows users to create voice clones from videos, which is particularly useful for:
- Creating voice clones from recorded lectures
- Voice cloning from interview videos
- Generating voices from video content without separate audio files

## Voice Management Features

### Viewing Cloned Voices

All voice clones are automatically stored in your user profile and can be accessed through:
1. The "My Cloned Voices" panel
2. The voice selection dropdown in the TTS panel (for English voices)
3. The dedicated "Cloned Voice TTS" panel

Each cloned voice displays:
- Custom name (if renamed) or original ElevenLabs name
- Voice ID (first 8 characters)
- Creation date
- Original file name

### Renaming Cloned Voices

You can customize how your cloned voices appear in the UI:
1. Navigate to "My Cloned Voices" or "Cloned Voice TTS" panel
2. Click the pencil icon next to any voice
3. Enter a new display name
4. Click the checkmark to save

Note: Renaming only affects the UI display name. The original ElevenLabs voice ID is preserved for all API calls.

### Using Cloned Voices in TTS

Cloned voices are automatically available in the TTS panel:
1. Select "International" as language type
2. Select "English (US)" as language
3. Cloned voices appear at the top of the voice list with a microphone icon
4. Select any cloned voice to generate speech

## Technical Improvements Made

1. **Official SDK Integration**: Replaced manual API calls with the official ElevenLabs JavaScript SDK for better reliability and feature support
2. **Database Integration**: Added MongoDB storage for cloned voices with full metadata
3. **Audio Storage Management**: Implemented per-user local storage for all generated audio files
4. **Voice Management**: Implemented UI for viewing, renaming, and testing cloned voices
5. **Dedicated TTS Panel**: Created a dedicated panel for generating speech with cloned voices
6. **Audio File Management**: Created a dedicated panel for managing all generated audio files
7. **Error Handling**: Enhanced error handling with detailed error messages
8. **Stream Handling**: Proper handling of audio streams for both cloning and generation
9. **Resource Cleanup**: Temporary file cleanup after voice cloning operations
10. **Video Support**: Added video-to-audio extraction for broader input format support
11. **Soft-Delete**: Implemented soft-delete functionality for audio files
12. **Custom Voice Naming**: Added support for custom voice names during cloning
13. **Audio Duration Validation**: Added audio duration checking to prevent API credit waste

## API Endpoints

### Voice Cloning
```
POST /api/voice-cloning/clone
Content-Type: multipart/form-data

Form fields:
- audio: Audio or video file (MP3, WAV, OGG, MP4, AVI, MOV, MKV, WMV, FLV, WEBM)
- custom_name: string (optional, custom name for the cloned voice)
```

### Voice Generation with Cloned Voice
```
POST /api/voice-cloning/generate
Content-Type: application/json

JSON body:
{
  "voiceId": "voice_id_from_cloning",
  "text": "Text to generate speech for",
  "language": "en-US",
  "playbackSpeed": 1.0 // optional
}
```

### Document-based Voice Generation with Cloned Voice
```
POST /api/voice-cloning/generate-file
Content-Type: multipart/form-data

Form fields:
- file: Document file (PDF, DOCX, TXT)
- voiceId: "voice_id_from_cloning"
- language: "en-US"
- playbackSpeed: 1.0 // optional
```

### List User's Cloned Voices
```
GET /api/voice-cloning/list
```

### Rename Cloned Voice
```
PUT /api/voice-cloning/rename/:voiceId
Content-Type: application/json

JSON body:
{
  "uiName": "New display name"
}
```

## Troubleshooting

Common issues and solutions:

1. **Voice cloning fails with "Invalid API key"**: Verify your ELEVENLABS_API_KEY in the backend .env file
2. **ffmpeg not found**: Ensure ffmpeg is installed and added to your system PATH
3. **Large file upload fails**: Check if the file exceeds the 50MB limit
4. **Video processing fails**: Verify the video format is supported and not corrupted
5. **Voices not appearing in TTS**: Ensure you're using International language type and English (US) language
6. **Audio too short error**: Ensure your audio file is at least 60 seconds long
7. **Audio files not playing**: Check if the audio files exist in the local storage folders

## Next Steps

1. Explore the [ElevenLabs Voice Cloning API documentation](https://elevenlabs.io/docs/api-reference/voices/ivc/create) for advanced features
2. Consider implementing Professional Voice Cloning for higher quality results
3. Add support for additional audio/video formats if needed