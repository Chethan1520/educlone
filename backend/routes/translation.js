const express = require('express');
const authMiddleware = require('../middleware/auth');
const { translateText } = require('../services/translationService');
const User = require('../models/User');
const multer = require('multer');
const documentService = require('../services/documentService');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

router.post('/translate', authMiddleware, upload.single('document'), async (req, res) => {
  try {
    const { text, targetLanguage, sourceLanguage } = req.body;
    let sourceText = text || '';

    // If a document file is uploaded, extract text from it
    if (req.file) {
      try {
        // Validate file type
        const validation = documentService.validateFile({
          name: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size
        }, 10); // 10MB limit
        
        if (!validation.valid) {
          return res.status(400).json({ message: validation.error });
        }
        
        // Extract text from document
        sourceText = await documentService.extractText(
          req.file.buffer, 
          req.file.mimetype, 
          req.file.originalname
        );
      } catch (docError) {
        console.error('Document processing error:', docError);
        return res.status(400).json({ 
          message: 'Failed to process document file',
          details: docError.message 
        });
      }
    }

    if (!sourceText.trim() || !targetLanguage) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Use 'raw' mode for translation page
    const result = await translateText(sourceText, targetLanguage, sourceLanguage, 'raw');
    
    // Check if translation service returned an error
    if (result.error) {
      // Return the specific error from the translation service
      return res.status(503).json({ 
        message: result.error,
        details: result.details
      });
    }

    // Save to history only if translation was successful
    await User.findByIdAndUpdate(req.user._id, {
      $push: {
        history: {
          type: 'translation',
          sourceText: sourceText,
          targetLang: targetLanguage,
          translatedText: result.translation,
          date: new Date()
        }
      }
    });

    res.json(result);
  } catch (error) {
    console.error('Translation route error:', error);
    res.status(500).json({ 
      message: 'Translation service encountered an unexpected error. Please try again.',
      details: 'Internal server error'
    });
  }
});

module.exports = router;