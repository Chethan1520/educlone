const express = require('express');
const path = require('path');
const authMiddleware = require('../middleware/auth');
const { 
  getUserAudioFiles, 
  deleteAudioFile, 
  getAudioFileStream,
  saveAudioFile
} = require('../services/audioStorageService');

const router = express.Router();

// Get all active audio files for the logged-in user
router.get('/files', authMiddleware, async (req, res) => {
  try {
    const audioFiles = await getUserAudioFiles(req.user._id);
    res.json(audioFiles);
  } catch (error) {
    console.error('Error fetching audio files:', error);
    res.status(500).json({ 
      message: 'Failed to fetch audio files',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Stream audio file for playback
router.get('/files/:id/play', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find the audio file metadata
    const AudioMetadata = require('../services/audioStorageService').AudioMetadata;
    const audioFile = await AudioMetadata.findById(id);
    
    if (!audioFile) {
      return res.status(404).json({ message: 'Audio file not found' });
    }
    
    if (audioFile.userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized access to audio file' });
    }
    
    if (audioFile.deleted) {
      return res.status(404).json({ message: 'Audio file has been deleted' });
    }
    
    // Check if file exists
    if (!require('fs').existsSync(audioFile.filePath)) {
      return res.status(404).json({ message: 'Audio file not found on disk' });
    }
    
    // Set headers for streaming
    res.set({
      'Content-Type': 'audio/mpeg',
      'Accept-Ranges': 'bytes'
    });
    
    // Stream the audio file
    const stream = getAudioFileStream(audioFile.filePath);
    stream.pipe(res);
  } catch (error) {
    console.error('Error streaming audio file:', error);
    res.status(500).json({ 
      message: 'Failed to stream audio file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Download audio file
router.get('/files/:id/download', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Find the audio file metadata
    const AudioMetadata = require('../services/audioStorageService').AudioMetadata;
    const audioFile = await AudioMetadata.findById(id);
    
    if (!audioFile) {
      return res.status(404).json({ message: 'Audio file not found' });
    }
    
    if (audioFile.userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Unauthorized access to audio file' });
    }
    
    if (audioFile.deleted) {
      return res.status(404).json({ message: 'Audio file has been deleted' });
    }
    
    // Check if file exists
    if (!require('fs').existsSync(audioFile.filePath)) {
      return res.status(404).json({ message: 'Audio file not found on disk' });
    }
    
    // Set headers for download
    res.set({
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': `attachment; filename="${path.basename(audioFile.filePath)}"`
    });
    
    // Stream the audio file for download
    const stream = getAudioFileStream(audioFile.filePath);
    stream.pipe(res);
  } catch (error) {
    console.error('Error downloading audio file:', error);
    res.status(500).json({ 
      message: 'Failed to download audio file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Delete audio file (soft delete)
router.delete('/files/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const deletedFile = await deleteAudioFile(req.user._id, id);
    
    res.json({ 
      success: true, 
      message: 'Audio file deleted successfully',
      file: deletedFile
    });
  } catch (error) {
    console.error('Error deleting audio file:', error);
    res.status(500).json({ 
      message: 'Failed to delete audio file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

module.exports = router;