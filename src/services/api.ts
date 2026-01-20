import axios from 'axios';
import { TTSRequest, TranslationRequest } from '../types';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    console.log('API: Adding authorization header with token');
  } else {
    console.warn('API: No token found in localStorage');
  }
  console.log('API: Making request to:', config.method?.toUpperCase(), config.url);
  return config;
});

// Add response interceptor for better error logging
api.interceptors.response.use(
  (response) => {
    console.log('API: Response received:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('API: Response error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    });

    // Dispatch custom event for global error handling (Reload button in Header)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('EDUCLONE_API_ERROR'));
    }

    return Promise.reject(error);
  }
);

export const authAPI = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (name: string, email: string, password: string) => {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },

  verifyToken: async (token: string) => {
    const response = await api.get('/auth/verify', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  }
};

export const ttsAPI = {
  generateSpeech: async (request: TTSRequest) => {
    const response = await api.post('/tts/generate', request, {
      responseType: 'blob'
    });
    return response.data;
  },
  generateSpeechFile: async (formData: FormData) => {
    const response = await api.post('/tts/generate-file', formData, {
      responseType: 'blob',
      timeout: 120000 // 2 minutes timeout for file processing
    });
    return response.data;
  },
  // New streaming TTS method
  generateSpeechStream: async (request: TTSRequest) => {
    const response = await api.post('/tts-streaming/generate', request, {
      responseType: 'stream'
    });
    return response.data;
  }
};

export const sttAPI = {
  transcribeAudio: async (request: FormData) => {
    const response = await api.post('/stt/transcribe', request);
    return response.data;
  },
  transcribeTranslate: async (request: FormData) => {
    const response = await api.post('/stt/transcribe-translate', request);
    return response.data;
  }
};

// Define the type for cloned voices (matching the new requirements)
export interface ClonedVoice {
  userId: string;
  voiceId: string;
  originalName: string;
  uiName: string | null;
  createdAt: string;
}

// Define the type for all voices
export interface Voice {
  voiceId: string;
  name: string;
  category: string;
  description?: string;
  isCloned: boolean;
  createdAt?: string;
}

// Define the type for voice settings
export interface VoiceSettings {
  stability: number | null;
  similarity_boost: number | null;
  style: number | null;
  use_speaker_boost: boolean | null;
}

// Define the type for edit voice settings response
export interface EditVoiceSettingsResponse {
  status: string;
}

// Define the type for voice generation request
export interface VoiceGenerationRequest {
  voiceId: string;
  text: string;
  language: string;
  playbackSpeed?: number;
  voiceSettings?: Partial<VoiceSettings>;
}

// Define the type for audio metadata
export interface AudioMetadata {
  _id: string;
  userId: string;
  voiceId: string | null;
  uiName: string | null;
  language: string;
  filePath: string;
  text: string;
  createdAt: string;
  deleted: boolean;
}

export const voiceCloningAPI = {
  cloneVoice: async (audioFile: File, customName: string | null = null) => {
    const formData = new FormData();
    formData.append('audio', audioFile);
    if (customName) {
      formData.append('custom_name', customName);
    }
    const response = await api.post('/voice-cloning/clone', formData);
    return response.data;
  },

  // Updated generate function to match new requirements
  generateSpeechWithClonedVoice: async (request: VoiceGenerationRequest) => {
    try {
      const response = await api.post('/voice-cloning/generate', request, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('API Error in generateSpeechWithClonedVoice:', error);
      // Re-throw the error so it can be handled by the calling function
      throw error;
    }
  },

  // Generate speech from document file with cloned voice
  generateSpeechFromFileWithClonedVoice: async (formData: FormData) => {
    try {
      const response = await api.post('/voice-cloning/generate-file', formData, {
        responseType: 'blob',
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return response.data;
    } catch (error) {
      console.error('API Error in generateSpeechFromFileWithClonedVoice:', error);
      // Re-throw the error so it can be handled by the calling function
      throw error;
    }
  },

  // GET /api/voice-cloning/list → return all voices for the logged-in user
  listClonedVoices: async (): Promise<ClonedVoice[]> => {
    try {
      const response = await api.get('/voice-cloning/list');
      return response.data;
    } catch (error) {
      console.error('API Error in listClonedVoices:', error);
      throw error;
    }
  },

  // GET /api/voice-cloning/voices → return all available voices (premade + cloned)
  listAllVoices: async (): Promise<Voice[]> => {
    try {
      const response = await api.get('/voice-cloning/voices');
      return response.data;
    } catch (error) {
      console.error('API Error in listAllVoices:', error);
      throw error;
    }
  },

  // PUT /api/voice-cloning/rename/:voiceId → update uiName only
  renameClonedVoice: async (voiceId: string, uiName: string): Promise<ClonedVoice> => {
    try {
      const response = await api.put(`/voice-cloning/rename/${voiceId}`, { uiName });
      return response.data;
    } catch (error) {
      console.error('API Error in renameClonedVoice:', error);
      throw error;
    }
  },

  // DELETE /api/voice-cloning/delete/:voiceId → delete a cloned voice
  deleteClonedVoice: async (voiceId: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await api.delete(`/voice-cloning/delete/${voiceId}`);
      return response.data;
    } catch (error) {
      console.error('API Error in deleteClonedVoice:', error);
      throw error;
    }
  },

  // GET /api/voice-cloning/default-settings → get default voice settings
  getDefaultVoiceSettings: async (): Promise<VoiceSettings> => {
    try {
      const response = await api.get('/voice-cloning/default-settings');
      return response.data;
    } catch (error) {
      console.error('API Error in getDefaultVoiceSettings:', error);
      throw error;
    }
  },

  // GET /api/voice-cloning/settings/:voiceId → get voice settings for a specific voice
  getVoiceSettings: async (voiceId: string): Promise<VoiceSettings> => {
    try {
      const response = await api.get(`/voice-cloning/settings/${voiceId}`);
      return response.data;
    } catch (error) {
      console.error('API Error in getVoiceSettings:', error);
      throw error;
    }
  },

  // POST /api/voice-cloning/settings/:voiceId → edit voice settings for a specific voice
  editVoiceSettings: async (voiceId: string, settings: VoiceSettings): Promise<EditVoiceSettingsResponse> => {
    try {
      const response = await api.post(`/voice-cloning/settings/${voiceId}`, settings);
      return response.data;
    } catch (error) {
      console.error('API Error in editVoiceSettings:', error);
      throw error;
    }
  }
};

export const translationAPI = {
  translateText: async (request: TranslationRequest) => {
    const response = await api.post('/translation/translate', request);
    return response.data;
  },

  translateDocument: async (formData: FormData) => {
    const response = await api.post('/translation/translate', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  }
};

// Audio management API
export const audioAPI = {
  // Get all active audio files for the logged-in user
  getUserAudioFiles: async (): Promise<AudioMetadata[]> => {
    const response = await api.get('/audio/files');
    return response.data;
  },

  // Stream audio file for playback
  streamAudioFile: async (id: string): Promise<Blob> => {
    const response = await api.get(`/audio/files/${id}/play`, {
      responseType: 'blob'
    });
    return response.data;
  },

  // Download audio file
  downloadAudioFile: async (id: string): Promise<Blob> => {
    const response = await api.get(`/audio/files/${id}/download`, {
      responseType: 'blob'
    });
    return response.data;
  },

  // Delete audio file (soft delete)
  deleteAudioFile: async (id: string): Promise<{ success: boolean; message: string; file: AudioMetadata }> => {
    const response = await api.delete(`/audio/files/${id}`);
    return response.data;
  }
};

export const historyAPI = {
  getUserHistory: async () => {
    const response = await api.get('/history');
    return response.data;
  },

  deleteHistoryItem: async (id: string): Promise<{ success: boolean; message: string }> => {
    console.log('API: Attempting to delete history item with ID:', id);
    console.log('API: Making DELETE request to:', `/history/${id}`);
    try {
      const response = await api.delete(`/history/${id}`);
      console.log('API: Delete response:', response);
      return response.data;
    } catch (error: unknown) {
      console.error('API: Delete request failed:', error);
      throw error;
    }
  },

  downloadPDF: async (type: string, data: Record<string, string | number | boolean>) => {
    const response = await api.post('/history/download-pdf', { type, data }, {
      responseType: 'blob'
    });
    return response.data;
  }
};

// ElevenLabs Speech-to-Text API integration (auto language detection, scribe_v1 model)
export async function transcribeWithElevenLabs(audioFile: File | Blob): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('audio', audioFile, (audioFile as File).name || 'audio.wav');
    formData.append('model_id', 'scribe_v1');

    const response = await axios.post(
      'https://api.elevenlabs.io/v1/speech-to-text',
      formData,
      {
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY || '',
          // Let browser/axios set Content-Type with boundary
        },
      }
    );
    return response.data.text;
  } catch (error: unknown) {
    console.error('ElevenLabs STT error:', error);
    throw new Error('Failed to transcribe audio with ElevenLabs');
  }
}

// ElevenLabs Voice Isolator API integration
export async function isolateVoiceWithElevenLabs(audioFile: File, customFilename?: string): Promise<Blob> {
  try {
    const formData = new FormData();
    formData.append('audio', audioFile, audioFile.name);

    // Add custom filename if provided
    if (customFilename) {
      formData.append('filename', customFilename);
    }

    const response = await api.post('/voice-isolator/isolate', formData, {
      responseType: 'blob',
      timeout: 300000 // 5 minutes timeout for large files
    });

    return response.data;
  } catch (error: unknown) {
    console.error('ElevenLabs Voice Isolator error:', error);

    // Try to extract error message from response
    if (axios.isAxiosError(error) && error.response) {
      // If it's a blob response (which is what we expect for errors from this endpoint)
      if (error.response.data instanceof Blob) {
        // Try to read the blob as text to get the error message
        try {
          const errorText = await error.response.data.text();
          try {
            const errorJson = JSON.parse(errorText);
            throw new Error(errorJson.error || errorJson.message || 'Failed to isolate voice with ElevenLabs');
          } catch (jsonError) {
            // If not JSON, use the text directly
            throw new Error(errorText || 'Failed to isolate voice with ElevenLabs');
          }
        } catch (blobError) {
          throw new Error('Failed to isolate voice with ElevenLabs');
        }
      } else if (typeof error.response.data === 'object') {
        // If it's already an object
        throw new Error(
          (error.response.data as any).error ||
          (error.response.data as any).message ||
          'Failed to isolate voice with ElevenLabs'
        );
      }
    }

    throw new Error('Failed to isolate voice with ElevenLabs');
  }
}