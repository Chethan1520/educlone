export interface User {
  _id?: string;
  name: string;
  email: string;
  passwordHash?: string;
  history: HistoryItem[];
  createdAt?: Date;
}

export interface HistoryItem {
  _id?: string;
  type: 'tts' | 'stt' | 'translation' | 'voice-cloning' | 'ask-ai';
  text?: string;
  voice?: string;
  language?: string;
  sourceText?: string;
  targetLang?: string;
  transcript?: string;
  audioUrl?: string;
  response?: string;
  date: Date;
}

export interface TTSRequest {
  text: string;
  language: string;
  voice: string;
  engine: 'sarvam' | 'elevenlabs';
  mode: 'tts' | 'tts-streaming';
  options?: {
    pitch?: number;
    pace?: number;
    loudness?: number;
    sample_rate?: number;
    enable_preprocessing?: boolean;
    audio_format?: 'mp3' | 'wav' | 'aac' | 'opus' | 'flac' | 'pcm' | 'mulaw' | 'alaw';
  };
}

export interface TranslationRequest {
  text: string;
  targetLanguage: string;
  sourceLanguage?: string;
}

export interface Theme {
  mode: 'light' | 'dark';
  toggle: () => void;
}