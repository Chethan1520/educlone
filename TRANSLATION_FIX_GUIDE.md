# Fix Translation Page - Setup Guide

## Issue
The Translation page appears empty because the backend translation service requires a Google Gemini API key that is not configured.

## Required Setup

### 1. Get a Google Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Sign in with your Google account
3. Create a new API key or use an existing one
4. Copy the API key

### 2. Configure Environment Variables
1. Navigate to the `backend` folder: `cd backend`
2. Copy the provided `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Edit the `.env` file and add your API keys:
   ```env
   # Required for translation
   GEMINI_API_KEY=your_gemini_api_key_here
   
   # Optional (for other features)
   SARVAM_API_KEY=your_sarvam_api_key_here
   ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
   
   # Database and authentication
   MONGO_URI=mongodb://localhost:27017/educlone
   JWT_SECRET=your_jwt_secret_here
   PORT=5000
   ```

### 3. Start the Services
1. **Start MongoDB** (if using local MongoDB)
2. **Start Backend**:
   ```bash
   cd backend
   npm install
   npm start
   ```
3. **Start Frontend** (in new terminal):
   ```bash
   cd project
   npm install
   npm run dev
   ```

### 4. Test Translation
1. Open the app in your browser (usually http://localhost:5173)
2. Log in or register
3. Navigate to the Translation page
4. Enter some text and select a target language
5. Click "Translate Text"

## What Was Fixed

1. **Enhanced Error Handling**: The translation service now provides clear error messages when API keys are missing
2. **Better UI Feedback**: The frontend now displays helpful error messages when translation fails
3. **Configuration Template**: Added `.env.example` file for easy setup
4. **Animation Fix**: Fixed missing animation properties in the Translation panel

## If You Still See Issues

1. Check browser console for errors
2. Check backend logs for API key errors
3. Verify your Gemini API key is valid and has translation permissions
4. Ensure MongoDB is running and accessible
5. Make sure all dependencies are installed (`npm install` in both frontend and backend folders)

## Alternative Quick Test (Without Full Setup)

If you want to quickly test if the UI is working, you can temporarily modify the translation service to return mock data by replacing the API call with:

```javascript
// In backend/services/translationService.js, temporarily replace the API call with:
return { translation: `[MOCK] Translated: ${text} -> ${targetLanguage}` };
```

This will show that the UI is working correctly, and you can then proceed with the proper API setup.