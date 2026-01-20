# Audio Controls Feature

This document describes the audio controls feature added to the TTS panel, which includes download and playback speed options.

## Overview

After generating speech from text, users now have additional controls to:
1. Play/Pause the generated audio
2. Adjust playback speed (0.5x to 2x)
3. Download the audio file

## Implementation Details

### Frontend Implementation

The audio controls are implemented in the TTSPanel component (`src/components/Features/TTSPanel.tsx`):

#### New State Variables
- `audioUrl`: Stores the object URL for the generated audio blob
- `isPlaying`: Tracks whether audio is currently playing
- `playbackRate`: Current playback speed (default: 1.0)
- `audioBlob`: Stores the raw audio blob for download functionality
- `audioRef`: Reference to the hidden audio element

#### New Functions
- `togglePlayback()`: Toggles audio play/pause state
- `handlePlaybackRateChange(rate)`: Updates playback speed
- `downloadAudio()`: Triggers audio file download

#### UI Components
1. **Play/Pause Button**: Toggles audio playback using PlayIcon/PauseIcon
2. **Speed Selector**: Dropdown with options from 0.5x to 2x speed
3. **Download Button**: Triggers file download with ArrowDownTrayIcon

### Audio Handling

When speech is generated:
1. The audio blob is stored in state
2. An object URL is created for playback
3. The audio element is controlled through the ref
4. On component unmount, the object URL is revoked to prevent memory leaks

### Supported Playback Speeds
- 0.5x (half speed)
- 0.75x (three-quarters speed)
- 1x (normal speed - default)
- 1.25x (one and a quarter speed)
- 1.5x (one and a half speed)
- 2x (double speed)

### Download Functionality
- Audio files are downloaded as "speech.wav" by default
- Uses the browser's native download mechanism
- Works with both text-to-speech and document-to-speech generation

## User Experience

### Workflow
1. User generates speech using existing TTS functionality
2. Audio controls appear below the generate button
3. User can play/pause audio, adjust speed, or download the file

### UI Design
- Clean, modern interface with consistent styling
- Responsive controls that work on all device sizes
- Visual feedback for play/pause state
- Intuitive speed selection dropdown
- Clear download button with icon

## Technical Considerations

### Memory Management
- Object URLs are properly revoked when no longer needed
- Audio element event listeners are cleaned up on unmount
- Blob references are maintained for download functionality

### Browser Compatibility
- Uses standard HTML5 audio API
- Compatible with all modern browsers
- Graceful error handling for playback issues

### Performance
- Minimal impact on application performance
- Efficient state management
- No additional network requests for controls

## Testing

The feature has been tested with:
- Mock audio blob generation
- Playback speed validation
- Download functionality verification

All tests pass successfully.

## Future Enhancements

Potential improvements that could be added:
1. Progress bar with seek functionality
2. Volume control slider
3. Additional audio formats for download
4. Playback time display
5. Loop/repeat functionality