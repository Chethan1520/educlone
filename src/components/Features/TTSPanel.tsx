import React, { useState, useEffect, useRef } from 'react';
import { AudioVisualizer } from '../Common/AudioVisualizer';
import { motion } from 'framer-motion';
import {
  SpeakerWaveIcon,
  ExclamationTriangleIcon,
  CheckIcon,
  XMarkIcon,
  ArrowDownTrayIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';
import Select from 'react-select';
import { ttsAPI, voiceCloningAPI, Voice, VoiceSettings } from '../../services/api';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { LANGUAGE_NAMES, VOICE_MAPPING } from '../../constants/voices';

export const TTSPanel: React.FC = () => {
  const { mode } = useTheme();
  const { addToast } = useToast();
  const isDark = mode === 'dark';
  const [text, setText] = useState('');
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings | null>(null);
  const [customVoiceSettings, setCustomVoiceSettings] = useState<Partial<VoiceSettings>>({});
  const [savingSettings, setSavingSettings] = useState(false);
  const [selectedEngine, setSelectedEngine] = useState<'indian' | 'international'>('international');
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [generationTime, setGenerationTime] = useState<number | null>(null);
  const [, setCurrentTime] = useState(0);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [showFileModal, setShowFileModal] = useState(false);
  const [fileContent, setFileContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Build language options for react-select based on selected engine
  const languageOptions = Object.entries(LANGUAGE_NAMES)
    .filter(([code]) => {
      if (selectedEngine === 'indian') {
        return VOICE_MAPPING.tts.Indian.languages.includes(code);
      } else {
        return Object.keys(VOICE_MAPPING.tts.International).includes(code);
      }
    })
    .map(([code, name]) => ({
      value: code,
      label: name
    }));

  // Build voice options for react-select based on selected engine and language
  const voiceOptions = selectedLanguage ? voices
    .filter((_voice) => {
      if (selectedEngine === 'indian') {
        return true;
      } else {
        return Object.keys(VOICE_MAPPING.tts.International).includes(selectedLanguage);
      }
    })
    .map(voice => ({
      value: voice,
      label: voice.name
    }))
    : [];

  const refreshVoices = async () => {
    if (selectedLanguage) {
      await fetchVoices();
    }
  };

  useEffect(() => {
    setSelectedLanguage(null);
    setSelectedVoice(null);
    setVoiceSettings(null);
    setCustomVoiceSettings({});
    setText('');
    setDocumentFile(null);
  }, [selectedEngine]);

  useEffect(() => {
    setSelectedVoice(null);
    setVoiceSettings(null);
    setCustomVoiceSettings({});
  }, [selectedLanguage]);

  useEffect(() => {
    fetchVoices();
  }, [selectedEngine, selectedLanguage]);

  useEffect(() => {
    (window as any).refreshTTSVoices = refreshVoices;
    return () => {
      delete (window as any).refreshTTSVoices;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  useEffect(() => {
    const audioElement = audioRef.current;
    if (!audioElement || !audioUrl) return;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setCurrentTime(0);
    };
    const handleLoadedMetadata = () => {
      setAudioDuration(audioElement.duration);
    };
    const handleTimeUpdate = () => {
      setCurrentTime(audioElement.currentTime);
    };
    const handleError = (e: any) => {
      console.error('Audio error:', e);
      setError('Failed to load audio. Please try regenerating.');
      addToast('error', 'Audio Error', 'Failed to load audio. Please try regenerating.');
    };
    const handleCanPlay = () => {
      if (audioElement.duration && !audioDuration) {
        setAudioDuration(audioElement.duration);
      }
    };

    audioElement.addEventListener('play', handlePlay);
    audioElement.addEventListener('pause', handlePause);
    audioElement.addEventListener('ended', handleEnded);
    audioElement.addEventListener('loadedmetadata', handleLoadedMetadata);
    audioElement.addEventListener('timeupdate', handleTimeUpdate);
    audioElement.addEventListener('error', handleError);
    audioElement.addEventListener('canplay', handleCanPlay);

    if (audioElement.readyState >= 1) {
      setAudioDuration(audioElement.duration);
    }

    audioElement.load();

    return () => {
      audioElement.removeEventListener('play', handlePlay);
      audioElement.removeEventListener('pause', handlePause);
      audioElement.removeEventListener('ended', handleEnded);
      audioElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audioElement.removeEventListener('timeupdate', handleTimeUpdate);
      audioElement.removeEventListener('error', handleError);
      audioElement.removeEventListener('canplay', handleCanPlay);
    };
  }, [audioUrl]);

  const fetchVoices = async () => {
    if (!selectedLanguage) {
      setVoices([]);
      return;
    }

    try {
      setLoading(true);
      let filteredVoices: Voice[] = [];

      if (selectedEngine === 'indian') {
        filteredVoices = VOICE_MAPPING.tts.Indian.voices.map((voiceName) => ({
          voiceId: `sarvam-${voiceName.toLowerCase()}`,
          name: voiceName,
          category: 'indian',
          description: 'Indian voice',
          isCloned: false
        }));
      } else {
        const allVoices = await voiceCloningAPI.listAllVoices();
        filteredVoices = allVoices.filter(voice => {
          if (selectedLanguage === 'en') {
            return voice.name && voice.category !== 'indian';
          } else {
            return voice.category !== 'indian';
          }
        });
      }

      setVoices(filteredVoices);

      if (!selectedVoice && filteredVoices.length > 0) {
        const defaultVoice = filteredVoices[0];
        setSelectedVoice(defaultVoice);

        if (selectedEngine === 'international' && defaultVoice.voiceId) {
          fetchVoiceSettings(defaultVoice.voiceId);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch voices:', err);
      setError(err.message || 'Failed to fetch voices');
    } finally {
      setLoading(false);
    }
  };

  const fetchVoiceSettings = async (voiceId: string) => {
    try {
      const settings = await voiceCloningAPI.getVoiceSettings(voiceId);
      setVoiceSettings(settings);
      setCustomVoiceSettings({});
    } catch (err: any) {
      console.error('Failed to fetch voice settings:', err);
      try {
        const defaultSettings = await voiceCloningAPI.getDefaultVoiceSettings();
        setVoiceSettings(defaultSettings);
        setCustomVoiceSettings({});
      } catch (defaultErr: any) {
        console.error('Failed to fetch default voice settings:', defaultErr);
        setError(defaultErr.message || 'Failed to fetch voice settings');
      }
    }
  };

  const handleVoiceChange = (option: any) => {
    const voice = option?.value || null;
    setSelectedVoice(voice);

    if (voice && selectedEngine === 'international') {
      fetchVoiceSettings(voice.voiceId);
    }
  };

  // clearDocument removed (unused) — file upload/remove logic handled inline where necessary

  const handleGenerateSpeech = async () => {
    if (!selectedLanguage) {
      setError('Please select a language');
      return;
    }

    if (selectedEngine === 'indian') {
      const supportedLanguages = [
        'en-IN', 'hi-IN', 'bn-IN', 'ta-IN', 'te-IN',
        'kn-IN', 'ml-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'or-IN'
      ];

      if (!supportedLanguages.includes(selectedLanguage)) {
        setError(`Unsupported language for Indian voices: ${selectedLanguage}`);
        return;
      }
    }

    if (!selectedVoice) {
      setError('Please select a voice');
      return;
    }

    if (!text.trim() && !documentFile) {
      setError('Please enter text or upload a document');
      return;
    }

    setLoading(true);
    setError('');
    setAudioUrl(null);
    setAudioDuration(null);
    setAudioDuration(null);
    setCurrentTime(0);
    setGenerationTime(null);
    const startTime = performance.now();

    try {
      const engine = selectedEngine === 'indian' ? 'sarvam' : 'elevenlabs';

      if (documentFile) {
        const formData = new FormData();
        formData.append('file', documentFile);
        formData.append('language', selectedLanguage || 'en');
        formData.append('voice', selectedVoice.voiceId.replace('sarvam-', ''));
        formData.append('engine', engine);

        const generatedAudioBlob = await ttsAPI.generateSpeechFile(formData);
        const generatedAudioUrl = URL.createObjectURL(generatedAudioBlob);
        setAudioUrl(generatedAudioUrl);

        const endTime = performance.now();
        setGenerationTime((endTime - startTime) / 1000);

        addToast('success', 'Speech Generated', 'Speech generated from document successfully!');
      } else {
        const generatedAudioBlob = await ttsAPI.generateSpeech({
          text,
          language: selectedLanguage || 'en',
          voice: selectedVoice.voiceId.replace('sarvam-', ''),
          engine,
          mode: 'tts',
          options: {
            pitch: customVoiceSettings.stability !== undefined && customVoiceSettings.stability !== null ?
              Math.max(-0.75, Math.min(0.75, (customVoiceSettings.stability * 1.5) - 0.75)) : 0,
            // Speed is handled separately in the main UI, not as part of voice settings
            pace: 1.0,
            loudness: customVoiceSettings.similarity_boost !== undefined && customVoiceSettings.similarity_boost !== null ?
              Math.max(0.1, Math.min(3.0, (customVoiceSettings.similarity_boost * 2.9) + 0.1)) : 1.0,
            sample_rate: 22050,
            enable_preprocessing: customVoiceSettings.use_speaker_boost !== undefined &&
              customVoiceSettings.use_speaker_boost !== null ? customVoiceSettings.use_speaker_boost : false,
            audio_format: 'wav'
          }
        });
        const generatedAudioUrl = URL.createObjectURL(generatedAudioBlob);
        setAudioUrl(generatedAudioUrl);

        const endTime = performance.now();
        setGenerationTime((endTime - startTime) / 1000);

        addToast('success', 'Speech Generated', 'Speech generated successfully!');
      }
    } catch (err: any) {
      console.error('Failed to generate speech:', err);
      const errorMessage = err.message || 'Failed to generate speech';
      setError(errorMessage);
      addToast('error', 'Generation Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const updateCustomSetting = (key: keyof VoiceSettings, value: number | boolean | null) => {
    setCustomVoiceSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const getEffectiveSetting = (key: keyof VoiceSettings): number | boolean | null => {
    return customVoiceSettings[key] !== undefined
      ? customVoiceSettings[key]
      : voiceSettings?.[key]
      ?? null;
  };

  const handleSaveSettings = async () => {
    if (!selectedVoice) {
      setError('Please select a voice first');
      return;
    }

    setSavingSettings(true);
    setError('');

    try {
      // Create a complete settings object with current values or defaults
      const settingsToUpdate: VoiceSettings = {
        stability: customVoiceSettings.stability !== undefined
          ? customVoiceSettings.stability
          : (voiceSettings?.stability ?? 0.75),
        similarity_boost: customVoiceSettings.similarity_boost !== undefined
          ? customVoiceSettings.similarity_boost
          : (voiceSettings?.similarity_boost ?? 0.75),
        style: customVoiceSettings.style !== undefined
          ? customVoiceSettings.style
          : (voiceSettings?.style ?? 0.0),
        use_speaker_boost: customVoiceSettings.use_speaker_boost !== undefined
          ? customVoiceSettings.use_speaker_boost
          : (voiceSettings?.use_speaker_boost ?? true)
      };

      const response = await voiceCloningAPI.editVoiceSettings(selectedVoice.voiceId, settingsToUpdate);

      if (response.status === 'success' || response.status === 'ok') {
        addToast('success', 'Settings Saved', 'Voice settings saved successfully!');
        setVoiceSettings({
          ...voiceSettings,
          ...settingsToUpdate
        } as VoiceSettings);
        setCustomVoiceSettings({});
      } else {
        addToast('success', 'Settings Saved', 'Voice settings saved successfully!');
        setVoiceSettings({
          ...voiceSettings,
          ...settingsToUpdate
        } as VoiceSettings);
        setCustomVoiceSettings({});
      }
    } catch (err: any) {
      console.error('Failed to save voice settings:', err);
      addToast('error', 'Save Failed', err.message || 'Failed to save voice settings');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetToDefaults = async () => {
    if (!selectedVoice) {
      setError('Please select a voice first');
      return;
    }

    try {
      // Fetch default voice settings
      const defaultSettings = await voiceCloningAPI.getDefaultVoiceSettings();

      // Update the voice with default settings
      const response = await voiceCloningAPI.editVoiceSettings(selectedVoice.voiceId, defaultSettings);

      if (response.status === 'success' || response.status === 'ok') {
        addToast('success', 'Settings Reset', 'Voice settings reset to defaults successfully!');
        setVoiceSettings(defaultSettings);
        setCustomVoiceSettings({});
      } else {
        addToast('success', 'Settings Reset', 'Voice settings reset to defaults successfully!');
        setVoiceSettings(defaultSettings);
        setCustomVoiceSettings({});
      }
    } catch (err: any) {
      console.error('Failed to reset voice settings to defaults:', err);
      addToast('error', 'Reset Failed', err.message || 'Failed to reset voice settings to defaults');
    }
  };

  // togglePlayback removed (unused) — using native <audio controls> element instead

  // handlePlaybackRateChange removed (unused)

  // downloadAudio removed (unused) — download link exists in the UI when audioUrl is present

  const handleOpenFile = () => {
    if (!documentFile) return;

    try {
      const fileType = documentFile.type;
      const fileName = documentFile.name.toLowerCase();

      if (fileType === 'text/plain' || fileName.endsWith('.txt')) {
        // Handle text files directly
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result as string || '';
          setFileContent(content);
        };
        reader.onerror = () => {
          setFileContent('Error reading text file');
        };
        reader.readAsText(documentFile);
      } else {
        // For PDF and Word files, we'll show basic file info
        setFileContent(`Selected file: ${documentFile.name}
Size: ${(documentFile.size / 1024).toFixed(2)} KB
Type: ${documentFile.type || 'Unknown'}

This file will be processed by the server when generating speech.`);
      }
      setShowFileModal(true);
    } catch (error) {
      console.error('Error reading file:', error);
      setFileContent('Error reading file content');
      setShowFileModal(true);
    }
  };

  // formatTime removed (unused)

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
          className="p-2.5 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 shadow-md"
        >
          <SpeakerWaveIcon className="h-6 w-6 text-white" />
        </motion.div>
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 dark:text-white">Text-to-Speech</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">Convert text to speech with high quality voices</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 glass"
      >
        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-8 p-4 bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 border border-red-200 dark:border-red-800 rounded-xl backdrop-blur-sm"
          >
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <ExclamationTriangleIcon className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-red-800 dark:text-red-200 font-medium">Error</p>
                <p className="text-red-700 dark:text-red-300 text-sm mt-1">{error}</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Success Message - Removed as we're using popups instead */}

        <div className="space-y-8">
          {/* Engine Selection Group */}
          <div className="p-6 bg-white/40 dark:bg-slate-800/40 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
            <h3 className="text-base font-semibold mb-3 text-neutral-900 dark:text-white">Voice Engine</h3>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'Indian Voices', value: 'indian' },
                { label: 'International Voices', value: 'international' }
              ].map((btn) => (
                <motion.button
                  key={btn.value}
                  onClick={() => setSelectedEngine(btn.value as 'indian' | 'international')}
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${selectedEngine === btn.value
                    ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md'
                    : 'bg-neutral-100 dark:bg-neutral-700/50 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-600/50'
                    }`}
                >
                  {btn.label}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Language & Voice Selection Group */}
          <div className="p-6 bg-white/40 dark:bg-slate-800/40 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
            <h3 className="text-base font-semibold mb-4 text-neutral-900 dark:text-white">Voice Configuration</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Language Selection */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Language
                </label>
                <Select
                  value={selectedLanguage ? languageOptions.find(option => option.value === selectedLanguage) : null}
                  onChange={(option) => setSelectedLanguage(option?.value || null)}
                  options={languageOptions}
                  menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                  menuPosition="fixed"
                  menuPlacement="auto"
                  menuShouldBlockScroll
                  className="react-select-container"
                  classNamePrefix="react-select"
                  isDisabled={loading}
                  placeholder="Select Language"
                  theme={(theme) => ({
                    ...theme,
                    colors: {
                      ...theme.colors,
                      primary: '#4f46e5',
                      primary25: isDark ? '#3730a3' : '#eef2ff',
                      primary50: isDark ? '#4f46e5' : '#c7d2fe',
                      neutral0: isDark ? '#1f2937' : '#ffffff',
                      neutral80: isDark ? '#f9fafb' : '#1f2937',
                      neutral90: isDark ? '#f9fafb' : '#111827',
                    },
                  })}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    control: (base, state) => ({
                      ...base,
                      backgroundColor: isDark ? '#1f2937' : '#ffffff',
                      borderColor: isDark ? '#4b5563' : '#d1d5db',
                      borderRadius: '0.5rem',
                      minHeight: '42px',
                      boxShadow: state.isFocused ? '0 0 0 2px #4f46e5' : 'none',
                      borderWidth: '1px',
                      '&:hover': {
                        borderColor: isDark ? '#6b7280' : '#9ca3af',
                      },
                    }),
                    menu: (base) => ({
                      ...base,
                      backgroundColor: isDark ? '#1f2937' : '#ffffff',
                      border: isDark ? '1px solid #4b5563' : '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      zIndex: 50,
                      marginTop: '1px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                    }),
                    menuList: (base) => ({
                      ...base,
                      padding: '4px',
                      maxHeight: '200px',
                      borderRadius: '0.5rem',
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? '#4f46e5'
                        : state.isFocused
                          ? (isDark ? '#374151' : '#f3f4f6')
                          : (isDark ? '#1f2937' : '#ffffff'),
                      color: state.isSelected
                        ? '#ffffff'
                        : (isDark ? '#f9fafb' : '#111827'),
                      padding: '8px 12px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                      margin: '2px',
                      borderRadius: '4px',
                    }),
                    singleValue: (base) => ({
                      ...base,
                      color: isDark ? '#f9fafb' : '#111827',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                    }),
                    input: (base) => ({
                      ...base,
                      color: isDark ? '#f9fafb' : '#111827',
                    }),
                    placeholder: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      padding: '8px 12px',
                    }),
                    indicatorSeparator: (base) => ({
                      ...base,
                      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
                    }),
                    dropdownIndicator: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      padding: '8px',
                    }),
                    clearIndicator: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      padding: '8px',
                    }),
                  }}
                />
              </div>

              {/* Voice Selection */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                  Voice
                </label>
                <Select
                  value={selectedVoice ? voiceOptions.find(option => option.value && option.value.voiceId === selectedVoice.voiceId) : null}
                  onChange={handleVoiceChange}
                  options={voiceOptions}
                  menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
                  menuPosition="fixed"
                  menuPlacement="auto"
                  menuShouldBlockScroll
                  className="react-select-container"
                  classNamePrefix="react-select"
                  isDisabled={loading || !selectedLanguage}
                  placeholder="Select Voice"
                  theme={(theme) => ({
                    ...theme,
                    colors: {
                      ...theme.colors,
                      primary: '#4f46e5',
                      primary25: isDark ? '#3730a3' : '#eef2ff',
                      primary50: isDark ? '#4f46e5' : '#c7d2fe',
                      neutral0: isDark ? '#1f2937' : '#ffffff',
                      neutral80: isDark ? '#f9fafb' : '#1f2937',
                      neutral90: isDark ? '#f9fafb' : '#111827',
                    },
                  })}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                    control: (base, state) => ({
                      ...base,
                      backgroundColor: isDark ? '#1f2937' : '#ffffff',
                      borderColor: isDark ? '#4b5563' : '#d1d5db',
                      borderRadius: '0.5rem',
                      minHeight: '42px',
                      boxShadow: state.isFocused ? '0 0 0 2px #4f46e5' : 'none',
                      borderWidth: '1px',
                      '&:hover': {
                        borderColor: isDark ? '#6b7280' : '#9ca3af',
                      },
                    }),
                    menu: (base) => ({
                      ...base,
                      backgroundColor: isDark ? '#1f2937' : '#ffffff',
                      border: isDark ? '1px solid #4b5563' : '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      zIndex: 50,
                      marginTop: '1px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                    }),
                    menuList: (base) => ({
                      ...base,
                      padding: '4px',
                      maxHeight: '200px',
                      borderRadius: '0.5rem',
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? '#4f46e5'
                        : state.isFocused
                          ? (isDark ? '#374151' : '#f3f4f6')
                          : (isDark ? '#1f2937' : '#ffffff'),
                      color: state.isSelected
                        ? '#ffffff'
                        : (isDark ? '#f9fafb' : '#111827'),
                      padding: '8px 12px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                      margin: '2px',
                      borderRadius: '4px',
                    }),
                    singleValue: (base) => ({
                      ...base,
                      color: isDark ? '#f9fafb' : '#111827',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                    }),
                    input: (base) => ({
                      ...base,
                      color: isDark ? '#f9fafb' : '#111827',
                    }),
                    placeholder: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      padding: '8px 12px',
                    }),
                    indicatorSeparator: (base) => ({
                      ...base,
                      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
                    }),
                    dropdownIndicator: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      padding: '8px',
                    }),
                    clearIndicator: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      padding: '8px',
                    }),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Advanced Voice Settings - Progressive Disclosure */}
          {selectedEngine === 'international' && selectedVoice && voiceSettings && (
            <div className="p-6 bg-white/40 dark:bg-slate-800/40 rounded-2xl border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
              <button
                onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                className="flex items-center justify-between w-full text-left mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-lg p-2 -m-2"
                aria-expanded={showAdvancedSettings}
                aria-controls="advanced-settings"
              >
                <h3 className="text-base font-semibold text-neutral-900 dark:text-white">Advanced Voice Settings</h3>
                <div className="flex items-center space-x-2">
                  {(customVoiceSettings.stability !== undefined ||
                    customVoiceSettings.similarity_boost !== undefined ||
                    customVoiceSettings.style !== undefined ||
                    customVoiceSettings.use_speaker_boost !== undefined) && (
                      <span className="text-xs bg-indigo-100 dark:bg-indigo-900/30 text-indigo-800 dark:text-indigo-200 px-2 py-1 rounded-full">
                        Modified
                      </span>
                    )}
                  <ChevronDownIcon className={`h-5 w-5 text-neutral-500 dark:text-neutral-400 transition-transform ${showAdvancedSettings ? 'rotate-180' : ''}`} />
                </div>
              </button>

              <motion.div
                id="advanced-settings"
                initial={false}
                animate={{
                  height: showAdvancedSettings ? 'auto' : 0,
                  opacity: showAdvancedSettings ? 1 : 0
                }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="overflow-hidden"
              >
                <div className="pt-4 border-t border-neutral-200 dark:border-neutral-700">
                  <div className="flex justify-between items-center mb-6">
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      Fine-tune voice characteristics for optimal results
                    </p>
                    <div className="flex space-x-2">
                      {(customVoiceSettings.stability !== undefined ||
                        customVoiceSettings.similarity_boost !== undefined ||
                        customVoiceSettings.style !== undefined ||
                        customVoiceSettings.use_speaker_boost !== undefined) && (
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleSaveSettings}
                            disabled={savingSettings}
                            className="flex items-center space-x-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-md text-sm font-medium shadow hover:shadow-md transition-all"
                          >
                            {savingSettings ? (
                              <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                <span>Saving...</span>
                              </>
                            ) : (
                              <>
                                <CheckIcon className="h-4 w-4" />
                                <span>Save</span>
                              </>
                            )}
                          </motion.button>
                        )}
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleResetToDefaults}
                        className="flex items-center space-x-1 px-3 py-1.5 bg-neutral-600 hover:bg-neutral-700 text-white rounded-md text-sm font-medium shadow hover:shadow-md transition-all"
                      >
                        <ArrowDownTrayIcon className="h-4 w-4 rotate-180" />
                        <span>Reset to Defaults</span>
                      </motion.button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    {/* Stability/Clarity Slider */}
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                          Stability
                        </label>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">
                          {getEffectiveSetting('stability') !== null ? (getEffectiveSetting('stability') as number).toFixed(2) : 'N/A'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={getEffectiveSetting('stability') as number || 0}
                        onChange={(e) => updateCustomSetting('stability', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-neutral-200 rounded-lg appearance-none cursor-pointer dark:bg-neutral-700"
                      />
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        Voice consistency
                      </p>
                    </div>

                    {/* Similarity Boost Slider */}
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                          Clarity + Similarity
                        </label>
                        <span className="text-xs text-neutral-500 dark:text-neutral-400">
                          {getEffectiveSetting('similarity_boost') !== null ? (getEffectiveSetting('similarity_boost') as number).toFixed(2) : 'N/A'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={getEffectiveSetting('similarity_boost') as number || 0}
                        onChange={(e) => updateCustomSetting('similarity_boost', parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-neutral-200 rounded-lg appearance-none cursor-pointer dark:bg-neutral-700"
                      />
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        Speaker similarity
                      </p>
                    </div>

                    {/* Style Slider */}
                    {getEffectiveSetting('style') !== null && (
                      <div>
                        <div className="flex justify-between mb-1">
                          <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                            Style
                          </label>
                          <span className="text-xs text-neutral-500 dark:text-neutral-400">
                            {getEffectiveSetting('style') !== null ? (getEffectiveSetting('style') as number).toFixed(2) : 'N/A'}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={getEffectiveSetting('style') as number || 0}
                          onChange={(e) => updateCustomSetting('style', parseFloat(e.target.value))}
                          className="w-full h-1.5 bg-neutral-200 rounded-lg appearance-none cursor-pointer dark:bg-neutral-700"
                        />
                        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                          Voice style
                        </p>
                      </div>
                    )}

                    {/* Note: Speed is not part of voice settings, it's controlled via the main playback speed control */}
                  </div>

                  {/* Reset Settings Button */}
                  {(customVoiceSettings.stability !== undefined ||
                    customVoiceSettings.similarity_boost !== undefined ||
                    customVoiceSettings.style !== undefined ||
                    customVoiceSettings.use_speaker_boost !== undefined) && (
                      <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-neutral-700">
                        <button
                          onClick={() => setCustomVoiceSettings({})}
                          className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium"
                        >
                          Reset to Current Settings
                        </button>
                      </div>
                    )}
                </div>
              </motion.div>
            </div>
          )}

          {/* Text Input and Document Upload Section */}
          {selectedLanguage && selectedVoice && (
            <div className="p-6 bg-neutral-50 dark:bg-neutral-800/30 rounded-xl border border-neutral-200 dark:border-neutral-700">
              <h3 className="text-base font-semibold mb-3 text-neutral-900 dark:text-white">Text to Convert</h3>
              <div className="flex flex-col md:flex-row gap-4 items-center">
                <div className={`flex-1 transition-all duration-300 ${documentFile ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                  <textarea
                    ref={textAreaRef}
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      // Clear document when user starts typing
                      if (e.target.value.trim() && documentFile) {
                        setDocumentFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }
                    }}
                    placeholder={documentFile ? "Document uploaded - text input disabled" : "Enter the text you want to convert to speech..."}
                    rows={6}
                    className="w-full px-4 py-4 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-base leading-relaxed"
                    disabled={!!documentFile || loading}
                  />
                </div>
                <div className="flex flex-col items-center mx-2">
                  <div className="hidden md:block w-10 h-10 flex items-center justify-center">
                    <span className="bg-white dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 font-bold px-3 py-1 rounded-full shadow border border-neutral-200 dark:border-neutral-700 text-lg">OR</span>
                  </div>
                  <div className="block md:hidden w-full text-center my-2">
                    <span className="bg-white dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 font-bold px-3 py-1 rounded-full shadow border border-neutral-200 dark:border-neutral-700 text-lg">OR</span>
                  </div>
                </div>
                <div className={`flex-1 flex flex-col items-center justify-center transition-all duration-300 ${text.trim() ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
                  {!documentFile ? (
                    <label className={`w-full flex flex-col items-center px-4 py-6 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-semibold cursor-pointer shadow hover:shadow-xl transition-all border-2 border-dashed border-indigo-300 dark:border-purple-700 ${text.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}>
                      <input
                        type="file"
                        accept=".txt,.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.heic,.heif"
                        ref={fileInputRef}
                        onChange={e => {
                          if (e.target.files && e.target.files[0] && !text.trim()) {
                            const selectedFile = e.target.files[0];
                            const fileName = selectedFile.name.toLowerCase();
                            const validExtensions = ['.txt', '.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
                            const isValidFile = validExtensions.some(ext => fileName.endsWith(ext));

                            if (isValidFile) {
                              setDocumentFile(selectedFile);
                              setText('');
                            } else {
                              alert('Please select a valid file format: .txt, .pdf, .doc, .docx, or image');
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }
                          } else if (text.trim()) {
                            // Reset file input if text is present
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }
                        }}
                        className="hidden"
                        disabled={!!text.trim()}
                      />
                      <span className="text-base font-semibold mb-2">
                        {text.trim() ? 'Text entered - file upload disabled' : 'Upload Document'}
                      </span>
                      <span className="text-xs text-gray-200">
                        {text.trim() ? 'Clear text to enable file upload' : 'Supports documents and images'}
                      </span>
                    </label>
                  ) : (
                    <div className="w-full flex flex-col items-center px-4 py-6 bg-gradient-to-r from-blue-500 to-indigo-500 text-white rounded-xl font-semibold shadow-lg border-2 border-dashed border-blue-300 dark:border-indigo-700">
                      <span className="text-base font-semibold mb-2">Document Uploaded</span>
                      <span className="text-xs text-gray-200 mb-4">Ready for speech generation</span>
                      <div className="w-full flex items-center justify-between bg-white dark:bg-neutral-900 px-4 py-2 rounded-lg shadow border border-neutral-200 dark:border-neutral-700">
                        <span className="text-sm text-neutral-700 dark:text-neutral-200 font-medium truncate">{documentFile.name}</span>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            className="text-blue-500 text-xs font-semibold px-2 py-1 rounded hover:bg-blue-100 dark:hover:bg-blue-900 transition-all"
                            onClick={handleOpenFile}
                          >
                            Info
                          </button>
                          <button
                            type="button"
                            className="text-red-500 text-xs font-semibold px-2 py-1 rounded hover:bg-red-100 dark:hover:bg-red-900 transition-all"
                            onClick={() => {
                              setDocumentFile(null);
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                          >
                            Remove
                          </button>
                          <label className="text-blue-600 text-xs font-semibold px-2 py-1 rounded hover:bg-blue-100 dark:hover:bg-blue-900 transition-all cursor-pointer">
                            <input
                              type="file"
                              accept=".txt,.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.heic,.heif"
                              onChange={e => {
                                if (e.target.files && e.target.files[0]) {
                                  const selectedFile = e.target.files[0];
                                  const fileName = selectedFile.name.toLowerCase();
                                  const validExtensions = ['.txt', '.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
                                  const isValidFile = validExtensions.some(ext => fileName.endsWith(ext));

                                  if (isValidFile) {
                                    setDocumentFile(selectedFile);
                                    setText('');
                                  } else {
                                    alert('Please select a valid file format: .txt, .pdf, .doc, .docx, or image');
                                  }
                                }
                              }}
                              className="hidden"
                            />
                            Change
                          </label>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 text-center md:text-left">
                {documentFile ?
                  `Document uploaded successfully (${documentFile.name}). Remove file to use text input.` :
                  text.trim() ?
                    'Text entered. Clear text to enable document upload.' :
                    'You can either enter text or upload a document/image - mutually exclusive.'
                }
              </div>
            </div>
          )}

          {/* Generate Button */}
          <div className="flex justify-center mt-8">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleGenerateSpeech}
              disabled={loading || (!text.trim() && !documentFile) || !selectedLanguage || !selectedVoice}
              aria-label={loading ? 'Generating speech...' : 'Generate speech from text'}
              aria-describedby="generate-help-text"
              className={`px-8 py-4 rounded-xl font-semibold transition-all shadow-md focus:outline-none focus:ring-4 focus:ring-indigo-500/50 ${loading || (!text.trim() && !documentFile) || !selectedLanguage || !selectedVoice
                ? 'bg-neutral-200 dark:bg-neutral-700/50 text-neutral-500 dark:text-neutral-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-lg hover:from-indigo-700 hover:to-purple-700 focus:shadow-lg'
                }`}
            >
              {loading ? (
                <div className="flex items-center space-x-2">
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Generating...</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <SpeakerWaveIcon className="h-5 w-5" />
                  <span>
                    {loading ? 'Generating...' :
                      !selectedLanguage ? 'Select a Language' :
                        !selectedVoice ? 'Select a Voice' :
                          (!text.trim() && !documentFile) ? 'Enter Text or Upload File' :
                            'Generate Speech'}
                  </span>
                </div>
              )}
            </motion.button>
          </div>

          <p id="generate-help-text" className="sr-only">
            Click to convert your text or document to speech using the selected voice
          </p>

          {/* Enhanced Audio Player */}
          {audioUrl && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg"
            >
              <div className="flex flex-col space-y-4">
                <div className="flex justify-between items-center px-1">
                  <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    Generated in {generationTime?.toFixed(2)}s
                  </span>
                </div>
                <AudioVisualizer audioRef={audioRef} isPlaying={isPlaying} />
                <div className="flex items-center justify-between">
                  <audio
                    ref={audioRef}
                    controls
                    src={audioUrl}
                    className="flex-1"
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                  >
                    Your browser does not support the audio element.
                  </audio>
                  <motion.a
                    href={audioUrl}
                    download="speech.wav"
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="ml-4 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                  >
                    <ArrowDownTrayIcon className="h-5 w-5" />
                  </motion.a>
                </div>
              </div>
            </motion.div>
          )}

          {/* File Info Modal */}
          {showFileModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
              <div className="bg-white dark:bg-neutral-800 rounded-xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
                <div className="flex justify-between items-center p-4 border-b border-neutral-200 dark:border-neutral-700">
                  <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">File Information</h3>
                  <button
                    onClick={() => setShowFileModal(false)}
                    className="text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200"
                  >
                    <XMarkIcon className="h-6 w-6" />
                  </button>
                </div>
                <div className="p-4 overflow-y-auto flex-grow">
                  <pre className="whitespace-pre-wrap text-sm text-neutral-700 dark:text-neutral-300 font-mono">
                    {fileContent}
                  </pre>
                </div>
                <div className="p-4 border-t border-neutral-200 dark:border-neutral-700 flex justify-end">
                  <button
                    onClick={() => setShowFileModal(false)}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};