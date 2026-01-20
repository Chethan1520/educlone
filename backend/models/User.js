const mongoose = require('mongoose');

const historyItemSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['tts', 'stt', 'translation', 'voice-cloning', 'ask-ai', 'voice-isolator'],
    required: true
  },
  text: String,
  voice: String,
  language: String,
  sourceText: String,
  targetLang: String,
  transcript: String,
  audioUrl: String,
  response: String,
  date: {
    type: Date,
    default: Date.now
  }
});

// Schema for cloned voices
const clonedVoiceSchema = new mongoose.Schema({
  voiceId: {
    type: String,
    required: true
  },
  name: {
    type: String,
    required: true
  },
  uiName: {
    type: String,
    default: null
  },
  description: String,
  dateCreated: {
    type: Date,
    default: Date.now
  },
  // Store metadata about the original cloning
  originalName: String,
  cloningDate: Date,
  // Track which API key was used (0 for primary, 1 for secondary, etc.)
  apiKeyIndex: {
    type: Number,
    default: 0
  }
});

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  history: [historyItemSchema],
  // Add cloned voices array
  clonedVoices: [clonedVoiceSchema],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure case-insensitive unique emails at the database level
// strength: 2 makes comparison case-insensitive for ASCII
userSchema.index({ email: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('User', userSchema);