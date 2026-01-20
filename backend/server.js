const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const ttsRoutes = require('./routes/tts');
const ttsStreamingRoutes = require('./routes/ttsStreaming');
const sttRoutes = require('./routes/stt');
const voiceCloningRoutes = require('./routes/voiceCloning');
const translationRoutes = require('./routes/translation');
const historyRoutes = require('./routes/history');
const audioRoutes = require('./routes/audio');
const voiceIsolatorRoutes = require('./routes/voiceIsolator');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// File upload middleware
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  if (req.headers.authorization) {
    console.log('  - Authorization header present');
  } else {
    console.log('  - No authorization header');
  }
  next();
});

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch((err) => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tts', ttsRoutes);
app.use('/api/tts-streaming', ttsStreamingRoutes);
app.use('/api/stt', sttRoutes);
app.use('/api/voice-cloning', voiceCloningRoutes);
app.use('/api/translation', translationRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/audio', audioRoutes);
app.use('/api/voice-isolator', voiceIsolatorRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});