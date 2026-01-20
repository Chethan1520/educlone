const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// Define the audio metadata schema
const audioMetadataSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },
  voiceId: {
    type: String,
    default: null
  },
  uiName: {
    type: String,
    default: null
  },
  language: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  text: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  deleted: {
    type: Boolean,
    default: false
  }
});

const AudioMetadata = mongoose.model('AudioMetadata', audioMetadataSchema);

// Get the base directory for audio storage
const getBaseAudioDir = () => {
  return path.join(__dirname, '..', '..', 'voice_clips');
};

// Create user directories if they don't exist
const createUserDirectories = (userId) => {
  // Ensure userId is a string
  const userIdString = userId.toString();
  
  const baseDir = getBaseAudioDir();
  const userDir = path.join(baseDir, 'users', userIdString);
  const trashDir = path.join(baseDir, 'trash', userIdString);
  
  // Create directories if they don't exist
  if (!fs.existsSync(userDir)) {
    fs.mkdirSync(userDir, { recursive: true });
  }
  
  if (!fs.existsSync(trashDir)) {
    fs.mkdirSync(trashDir, { recursive: true });
  }
  
  return { userDir, trashDir };
};

// Generate a safe filename
const generateSafeFilename = (timestamp, voiceId, text) => {
  // Take first 50 characters of text and remove unsafe characters
  const safeText = text.substring(0, 50).replace(/[^a-zA-Z0-9]/g, '_');
  const safeVoiceId = voiceId ? voiceId.substring(0, 8) : 'tts';
  
  return `${timestamp}_${safeVoiceId}_${safeText}.mp3`;
};

// Save audio file and metadata
const saveAudioFile = async (userId, audioData, voiceId, uiName, language, text) => {
  try {
    console.log('Saving audio file, audioData type:', typeof audioData);
    console.log('AudioData has pipe:', audioData && typeof audioData.pipe);
    console.log('AudioData constructor:', audioData && audioData.constructor && audioData.constructor.name);
    
    // Ensure userId is a string
    const userIdString = userId.toString();
    
    // Create user directories
    const { userDir } = createUserDirectories(userIdString);
    
    // Generate filename
    const timestamp = Date.now();
    const filename = generateSafeFilename(timestamp, voiceId, text);
    const filePath = path.join(userDir, filename);
    
    // Handle different types of audio data
    if (audioData && typeof audioData.pipe === 'function') {
      // It's a ReadableStream, write it to file using pipe
      console.log('Writing ReadableStream to file');
      const writeStream = fs.createWriteStream(filePath);
      audioData.pipe(writeStream);
      
      // Wait for the stream to finish
      await new Promise((resolve, reject) => {
        writeStream.on('finish', resolve);
        writeStream.on('error', reject);
        audioData.on('error', reject);
      });
    } else {
      console.log('Writing Buffer/string to file');
      // Write audio file to disk (existing Buffer/string behavior)
      fs.writeFileSync(filePath, audioData);
    }
    
    // Save metadata to MongoDB
    const metadata = new AudioMetadata({
      userId: userIdString,
      voiceId: voiceId || null,
      uiName: uiName || null,
      language,
      filePath,
      text
    });
    
    await metadata.save();
    
    return {
      metadataId: metadata._id,
      filePath,
      filename
    };
  } catch (error) {
    console.error('Error saving audio file:', error);
    throw new Error('Failed to save audio file: ' + error.message);
  }
};

// Helper function to convert stream to buffer
const streamToBuffer = (stream) => {
  return new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', (err) => reject(err));
  });
};

// Get all active audio files for a user
const getUserAudioFiles = async (userId) => {
  try {
    // Ensure userId is a string
    const userIdString = userId.toString();
    
    const audioFiles = await AudioMetadata.find({
      userId: userIdString,
      deleted: false
    }).sort({ createdAt: -1 });
    
    return audioFiles;
  } catch (error) {
    console.error('Error fetching user audio files:', error);
    throw new Error('Failed to fetch audio files: ' + error.message);
  }
};

// Move audio file to trash (soft delete)
const deleteAudioFile = async (userId, metadataId) => {
  try {
    // Find the audio metadata
    const metadata = await AudioMetadata.findById(metadataId);
    
    if (!metadata) {
      throw new Error('Audio file not found');
    }
    
    // Ensure userId is a string for comparison
    const userIdString = userId.toString();
    
    // Convert userId to string for comparison since metadata.userId is stored as string
    if (metadata.userId !== userIdString) {
      throw new Error('Unauthorized access to audio file');
    }
    
    // Create trash directory if it doesn't exist
    const { trashDir } = createUserDirectories(userIdString);
    
    // Move file to trash
    const filename = path.basename(metadata.filePath);
    const trashFilePath = path.join(trashDir, filename);
    
    // Move file if it exists
    if (fs.existsSync(metadata.filePath)) {
      fs.renameSync(metadata.filePath, trashFilePath);
    }
    
    // Update metadata to mark as deleted
    metadata.deleted = true;
    metadata.filePath = trashFilePath;
    await metadata.save();
    
    return metadata;
  } catch (error) {
    console.error('Error deleting audio file:', error);
    throw new Error('Failed to delete audio file: ' + error.message);
  }
};

// Get audio file stream for playback
const getAudioFileStream = (filePath) => {
  if (!fs.existsSync(filePath)) {
    throw new Error('Audio file not found');
  }
  
  return fs.createReadStream(filePath);
};

// Get audio file buffer for download
const getAudioFileBuffer = (filePath) => {
  if (!fs.existsSync(filePath)) {
    throw new Error('Audio file not found');
  }
  
  return fs.readFileSync(filePath);
};

module.exports = {
  AudioMetadata,
  saveAudioFile,
  getUserAudioFiles,
  deleteAudioFile,
  getAudioFileStream,
  getAudioFileBuffer
};