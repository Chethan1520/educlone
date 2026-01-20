# EDUCLONE: AI-POWERED VOICE REPLICATION FOR EDUCATION

EDUCLONE is a state-of-the-art AI voice and language platform specifically engineered for educational institutions, content creators, and multilingual learning environments. By integrating industry-leading AI models, EDUCLONE provides a unified interface for high-fidelity Text-to-Speech (TTS), Speech-to-Text (STT), Real-time Translation, and Neural Voice Cloning.

## 📊 System Architecture

The following diagram illustrates the high-level architecture of the EDUCLONE platform:

```mermaid
graph TD
    subgraph "Frontend (React + Vite)"
        UI[User Interface]
        WS_Client[WebSocket Client]
        State[Global State Management]
    end

    subgraph "Backend (Node.js + Express)"
        API[REST API Endpoints]
        WS_Server[WebSocket Server]
        Middleware[Auth & Rate Limiting]
        Controllers[Feature Controllers]
        Services[AI Service Wrappers]
    end

    subgraph "Database & Storage"
        MongoDB[(MongoDB)]
        LocalStorage[Local Audio Storage]
    end

    subgraph "External AI Services"
        Sarvam[Sarvam AI - Indian Languages]
        ElevenLabs[ElevenLabs - Global Voice & Cloning]
        Gemini[Google Gemini - Translation]
    end

    UI --> Middleware
    Middleware --> API
    WS_Client <--> WS_Server
    API --> Controllers
    Controllers --> Services
    Services --> Sarvam
    Services --> ElevenLabs
    Services --> Gemini
    Controllers --> MongoDB
    Services --> LocalStorage
```

---

## 🚀 Key Features & Technical Details

### 1. Neural Text-to-Speech (TTS)
*   **Indian Language Specialization:** Powered by Sarvam AI's Bulbul v2, supporting 11 languages with 7 unique voice profiles.
    *   *Features:* Pitch control (-0.75 to 0.75), Pace control (0.3 to 3.0), and Loudness adjustment.
*   **Global Language Support:** Integration with ElevenLabs for 50+ international languages.
*   **Streaming Engine:** Custom WebSocket implementation for real-time, low-latency audio delivery.
*   **Document Processing:** Automated extraction and conversion of PDF, DOCX, and TXT files.

### 2. Intelligent Speech-to-Text (STT)
*   **High-Accuracy Transcription:** Multi-engine support (Sarvam/ElevenLabs) with automatic language detection.
*   **Diarization:** Identification of multiple speakers within a single audio stream.
*   **Video Intelligence:** Direct audio extraction and transcription from MP4, MKV, AVI, and other major video formats via `ffmpeg`.
*   **Multilingual Support:** Transcribe in one language and optionally translate to another in a single workflow.

### 3. Advanced Translation Services
*   **Context-Aware Translation:** Utilizing Google Gemini models for high-quality, nuanced translations.
*   **Bi-Directional Indian Languages:** Seamlessly translate between English and 11 major Indian languages.
*   **Document Translation:** Retains context while translating entire text files or documents.

### 4. Neural Voice Cloning
*   **Neural Replication:** Create a digital voice print from just 60 seconds of audio.
*   **Test Mode:** Sandbox environment for developers to verify cloning logic without consuming API credits.
*   **Voice Management:** Full lifecycle management (Rename/List/Delete) for custom neural voices.

### 5. AI Voice Isolator
*   **Neural De-noising:** Advanced algorithms to extract clear speech from noisy environments.
*   **Multi-Format Processing:** Supports up to 500MB files and 1-hour durations for large-scale educational content.

---

## 📂 Project Structure

```text
project/
├── backend/                # Server-side logic (Node.js/Express)
│   ├── models/             # Mongoose schemas (User, History, Audio)
│   ├── routes/             # API endpoint definitions (REST & WS)
│   ├── services/           # AI Service integrations (Sarvam, Gemini, etc.)
│   ├── middleware/         # Auth (JWT), Rate Limiting, File Upload
│   └── utils/              # Helper functions (File processing, etc.)
├── src/                    # Frontend application (React + TS)
│   ├── components/         # Reusable UI components
│   ├── contexts/           # React Context API for global state
│   ├── services/           # Frontend API client wrappers
│   └── types/              # TypeScript interfaces and types
├── voice_clips/            # Local storage for generated/cloned audio
└── public/                 # Static assets
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB (Mongoose) |
| **Core AI Engines** | Sarvam AI, ElevenLabs, Google Gemini |
| **Utilities** | ffmpeg (Video Proc), JWT (Security), Multer (Upload) |

---

## ⚙️ Environment Configuration

Ensure the following variables are set in your `backend/.env` file:

| Variable | Description | Requirement |
| :--- | :--- | :--- |
| `MONGO_URI` | MongoDB Connection String | **Required** |
| `JWT_SECRET` | Secret key for token signing | **Required** |
| `GEMINI_API_KEY` | Google AI Studio Key | **Required** |
| `SARVAM_API_KEY` | Sarvam AI Console Key | **Required** |
| `ELEVENLABS_API_KEY`| ElevenLabs API Key | **Required** |
| `PORT` | Backend Server Port (Default: 5000) | Optional |

---

## 🔄 Core Workflows

### Voice Cloning Data Flow
1. **Upload:** User provides audio/video sample via Frontend.
2. **Preprocessing:** Backend extracts audio using `ffmpeg` if the source is video.
3. **Cloning:** Service sends neural data to ElevenLabs; returns a unique `voice_id`.
4. **Storage:** Metadata (voice name, ID, user ref) is stored in MongoDB.
5. **Generation:** User selects the cloned voice; system passes `voice_id` to TTS engine for personalized output.

### Real-Time TTS Streaming
1. **Request:** Client initiates WebSocket connection.
2. **Chunking:** Text is broken into manageable chunks.
3. **Streaming:** Sarvam Streaming Service pipes audio buffers back to the client.
4. **Playback:** Frontend reconstructs audio buffers for seamless, gapless playback.

---

## 🛡️ Security & Performance
*   **JWT Authentication:** Stateful user sessions with secure, encrypted tokens.
*   **Rate Limiting:** Protects API endpoints from brute-force and DDoS attacks.
*   **Input Validation:** Strict sanitization of all incoming user data.
*   **Audio Optimization:** Streaming delivery reduces initial wait time by 75% for long texts.

---

## 🌐 Language Support Matrix (Sarvam AI)

| Language | Code | Native Support |
| :--- | :--- | :--- |
| English (India) | `en-IN` | ✅ |
| Hindi | `hi-IN` | ✅ |
| Bengali | `bn-IN` | ✅ |
| Tamil | `ta-IN` | ✅ |
| Telugu | `te-IN` | ✅ |
| Kannada | `kn-IN` | ✅ |
| Malayalam | `ml-IN` | ✅ |
| Marathi | `mr-IN` | ✅ |
| Gujarati | `gu-IN` | ✅ |
| Punjabi | `pa-IN` | ✅ |
| Odia | `od-IN` | ✅ |

---

## 📚 Related Documentation
Detailed guides for specific components can be found here:
- [Neural Voice Cloning Guide](VOICE_CLONING_GUIDE.md)
- [Translation Engine Setup](TRANSLATION_FIX_GUIDE.md)
- [Audio Storage Management](VOICE_ISOLATOR_AUDIO_STORAGE.md)
- [Audio Troubleshooting](AUDIO_TROUBLESHOOTING_GUIDE.md)

**EDUCLONE: Empowering the future of global education through responsible AI.** 🎤✨
