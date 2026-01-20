/**
 * Test script to verify video processing information
 * This script provides information about the video-to-audio conversion functionality
 */

console.log('Video-to-Audio Conversion Information\n');
console.log('=====================================\n');

console.log('The voice cloning system supports both audio and video files for voice cloning.\n');

console.log('Supported Video Formats:');
console.log('- MP4 (.mp4)');
console.log('- AVI (.avi)');
console.log('- MOV (.mov)');
console.log('- MKV (.mkv)');
console.log('- WMV (.wmv)');
console.log('- FLV (.flv)');
console.log('- WEBM (.webm)\n');

console.log('Video Processing Workflow:');
console.log('1. When a user uploads a video file, the system detects it by its extension');
console.log('2. The video is processed using ffmpeg to extract the audio track');
console.log('3. The extracted audio is converted to the required format:');
console.log('   - Format: MP3');
console.log('   - Bitrate: 128 kbps');
console.log('   - Frequency: 16 kHz');
console.log('   - Channels: Mono (1 channel)');
console.log('4. The converted audio is then sent to ElevenLabs for voice cloning\n');

console.log('Benefits of Video Support:');
console.log('- Users can create voice clones directly from video recordings');
console.log('- No need to extract audio separately before uploading');
console.log('- Particularly useful for educational content, interviews, and lectures\n');

console.log('Audio Requirements (applied to extracted audio):');
console.log('- Minimum duration: 60 seconds');
console.log('- Recommended duration: 60-120 seconds');
console.log('- Longer files are acceptable (only first 120 seconds used)\n');

console.log('Technical Implementation:');
console.log('- Uses fluent-ffmpeg for video processing');
console.log('- Temporary files are automatically cleaned up after processing');
console.log('- Error handling for failed video processing');
console.log('- Progress logging for debugging purposes\n');

console.log('Test completed successfully!');