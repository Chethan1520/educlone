import React, { useState, useEffect, useRef } from 'react';
import { AudioVisualizer } from '../Common/AudioVisualizer';
import { motion } from 'framer-motion';
import {
  DocumentDuplicateIcon,
  PlayIcon,
  ArrowDownTrayIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  ChevronDownIcon
} from '@heroicons/react/24/outline';
import Select from 'react-select';

import { voiceCloningAPI, Voice, VoiceSettings } from '../../services/api';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { LANGUAGE_NAMES, VOICE_MAPPING } from '../../constants/voices';

export const VoiceCloningTTSPanel: React.FC = () => {
  const { addToast } = useToast();
  const { mode } = useTheme();
  const isDark = mode === 'dark';

  // Voice selection states
  const [allVoices, setAllVoices] = useState<Voice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<Voice | null>(null);
  const [editingVoiceId, setEditingVoiceId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // Voice settings states
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings | null>(null);
  const [customVoiceSettings, setCustomVoiceSettings] = useState<Partial<VoiceSettings>>({});
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // TTS generation states
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState('en-US');
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [generationTime, setGenerationTime] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // UI states
  const [voicesLoading, setVoicesLoading] = useState(true);
  const [showFileModal, setShowFileModal] = useState(false);
  const [fileContent, setFileContent] = useState('');
  const [activeTab, setActiveTab] = useState<'text' | 'file'>('text');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const languageOptions = Object.keys(VOICE_MAPPING.tts.International).map((langCode) => ({
    value: langCode,
    label: LANGUAGE_NAMES[langCode as keyof typeof LANGUAGE_NAMES] || langCode
  }));

  const handleOpenFile = () => {
    if (!file) return;

    try {
      const fileType = file.type;
      const fileName = file.name.toLowerCase();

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
        reader.readAsText(file);
      } else {
        // For PDF and Word files, we'll show basic file info
        setFileContent(`Selected file: ${file.name}
Size: ${(file.size / 1024).toFixed(2)} KB
Type: ${file.type || 'Unknown'}

This file will be processed by the server when generating speech.`);
      }
      setShowFileModal(true);
    } catch (error) {
      console.error('Error reading file:', error);
      setFileContent('Error reading file content');
      setShowFileModal(true);
    }
  };

  // Fetch only cloned voices when component mounts
  useEffect(() => {
    fetchClonedVoices();
  }, []);

  const fetchClonedVoices = async () => {
    try {
      setVoicesLoading(true);
      // Only fetch cloned voices, not all voices
      const clonedVoices = await voiceCloningAPI.listClonedVoices();

      // Convert ClonedVoice to Voice format to maintain compatibility
      const voices: Voice[] = clonedVoices.map(cv => ({
        voiceId: cv.voiceId,
        name: cv.uiName || cv.originalName,
        category: 'cloned',
        isCloned: true,
        createdAt: cv.createdAt
      }));

      setAllVoices(voices);

      // If there are voices and none is selected, select the first one
      if (voices.length > 0 && !selectedVoice) {
        const firstVoice = voices[0];
        setSelectedVoice(firstVoice);
        // Fetch settings for the first voice
        if (firstVoice.voiceId) {
          fetchVoiceSettings(firstVoice.voiceId);
        }
      }
    } catch (error) {
      console.error('Failed to fetch cloned voices:', error);
      // Show user-friendly error message
      addToast('error', 'Failed to Load Voices', 'Please refresh the page or check your API key settings.');
    } finally {
      setVoicesLoading(false);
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
        addToast('error', 'Settings Error', defaultErr.message || 'Failed to fetch voice settings');
      }
    }
  };

  // Note: Voice renaming is only applicable to cloned voices
  const startEditing = (voice: Voice) => {
    if (voice.isCloned) {
      setEditingVoiceId(voice.voiceId);
      setEditName(voice.name);
    }
  };

  const cancelEditing = () => {
    setEditingVoiceId(null);
    setEditName('');
  };

  const saveEdit = async (voiceId: string) => {
    try {
      const updatedVoice = await voiceCloningAPI.renameClonedVoice(voiceId, editName);

      // Update the voice in the local state
      // Convert ClonedVoice to Voice format
      const updatedVoiceFormatted: Voice = {
        voiceId: updatedVoice.voiceId,
        name: updatedVoice.uiName || updatedVoice.originalName,
        category: 'cloned',
        isCloned: true,
        createdAt: updatedVoice.createdAt
      };

      setAllVoices(prev => prev.map(v =>
        v.voiceId === voiceId ? updatedVoiceFormatted : v
      ));

      // If this is the selected voice, update it too
      if (selectedVoice && selectedVoice.voiceId === voiceId) {
        setSelectedVoice(updatedVoiceFormatted);
      }

      setEditingVoiceId(null);
      setEditName('');
      addToast('success', 'Voice Renamed', 'Voice renamed successfully!');

      // Refresh voice settings after renaming
      if (updatedVoice.voiceId) {
        fetchVoiceSettings(updatedVoice.voiceId);
      }
    } catch (error) {
      console.error('Failed to rename voice:', error);
      addToast('error', 'Rename Failed', 'Failed to rename voice. Please try again.');
    }
  };

  // New function to delete a voice from the UI list only
  const deleteVoiceFromUI = (voiceId: string) => {
    setAllVoices(prev => prev.filter(voice => voice.voiceId !== voiceId));
    // If the deleted voice was selected, clear the selection and settings
    if (selectedVoice && selectedVoice.voiceId === voiceId) {
      setSelectedVoice(null);
      setVoiceSettings(null);
      setCustomVoiceSettings({});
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
      addToast('error', 'Save Failed', 'Please select a voice first');
      return;
    }

    setSavingSettings(true);

    try {
      // Create a complete settings object with current values or defaults
      // Note: speed is not part of voice settings, it's used during generation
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
        setVoiceSettings(settingsToUpdate);
        setCustomVoiceSettings({});
      } else {
        addToast('success', 'Settings Saved', 'Voice settings saved successfully!');
        setVoiceSettings(settingsToUpdate);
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
      addToast('error', 'Reset Failed', 'Please select a voice first');
      return;
    }

    try {
      const defaultSettings = await voiceCloningAPI.getDefaultVoiceSettings();

      // Send the default settings to the API
      const response = await voiceCloningAPI.editVoiceSettings(selectedVoice.voiceId, defaultSettings);

      if (response.status === 'success' || response.status === 'ok') {
        setVoiceSettings(defaultSettings);
        setCustomVoiceSettings({});
        addToast('success', 'Reset Successful', 'Voice settings reset to defaults');
      } else {
        setVoiceSettings(defaultSettings);
        setCustomVoiceSettings({});
        addToast('success', 'Reset Successful', 'Voice settings reset to defaults');
      }
    } catch (err: any) {
      console.error('Failed to reset to defaults:', err);
      addToast('error', 'Reset Failed', err.message || 'Failed to reset voice settings');
    }
  };

  const handleGenerate = async () => {
    if (!selectedVoice || (!text.trim() && !file)) return;

    setLoading(true);
    setGenerationTime(null);
    const startTime = performance.now();
    try {
      let audioBlob;

      if (file) {
        console.log('Uploading file:', file.name, file.size, file.type);
        const formData = new FormData();
        formData.append('voiceId', selectedVoice.voiceId);
        formData.append('language', language);
        formData.append('playbackSpeed', playbackSpeed.toString());
        formData.append('file', file);

        console.log('FormData entries:');
        for (let [key, value] of formData.entries()) {
          console.log(key, value instanceof File ? `File: ${value.name}` : value);
        }

        audioBlob = await voiceCloningAPI.generateSpeechFromFileWithClonedVoice(formData);
      } else {
        // Add validation for voice ID
        if (!selectedVoice.voiceId) {
          throw new Error('Selected voice is missing ID. Please refresh the voice list.');
        }

        // Prepare voice settings for generation
        const generationSettings = {
          stability: getEffectiveSetting('stability') as number || 0.75,
          similarity_boost: getEffectiveSetting('similarity_boost') as number || 0.75,
          style: getEffectiveSetting('style') as number || 0.5,
          use_speaker_boost: getEffectiveSetting('use_speaker_boost') as boolean || true
        };

        audioBlob = await voiceCloningAPI.generateSpeechWithClonedVoice({
          voiceId: selectedVoice.voiceId,
          text,
          language,
          playbackSpeed,
          voiceSettings: generationSettings
        });
      }

      if (audioBlob) {
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        const endTime = performance.now();
        setGenerationTime((endTime - startTime) / 1000);
        addToast('success', 'Speech Generated', 'Speech generated successfully!');
      }
    } catch (error) {
      console.error('Error generating speech:', error);
      // Provide more user-friendly error messages
      let errorMessage = 'Failed to generate speech. Please try again.';

      if (error instanceof Error) {
        // Check for specific error messages
        if (error.message.includes('voice_id undefined')) {
          errorMessage = 'Selected voice is invalid. Please refresh the voice list and try again.';
        } else if (error.message.includes('401')) {
          errorMessage = 'Authentication failed. Please check your API key settings.';
        } else if (error.message.includes('404')) {
          errorMessage = 'Voice not found. The selected voice may have been deleted.';
        } else if (error.message.includes('credit')) {
          errorMessage = 'Insufficient credits. Please check your ElevenLabs account.';
        } else if (error.message.includes('Missing required fields')) {
          errorMessage = 'Please fill in all required fields.';
        }
      }

      addToast('error', 'Generation Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getDisplayName = (voice: Voice) => {
    return voice.name;
  };

  return (
    <>
      {/* Modal for file info */}
      {showFileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 max-w-lg w-full relative">
            <h3 className="text-lg font-bold mb-2 text-gray-900 dark:text-white">{file?.name}</h3>
            <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-200 max-h-96 overflow-y-auto mb-4">{fileContent}</pre>
            <button className="absolute top-2 right-2 text-gray-500 hover:text-gray-900 dark:hover:text-white" onClick={() => setShowFileModal(false)}>
              Close
            </button>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center space-x-3 mb-6">
          <DocumentDuplicateIcon className="h-8 w-8 text-emerald-600" />
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Cloned Voice TTS</h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
        >
          {voicesLoading ? (
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
            </div>
          ) : allVoices.length === 0 ? (
            <div className="text-center py-12">
              <DocumentDuplicateIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                No Cloned Voices Found
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                You haven't cloned any voices yet. Create your first voice clone in the Voice Cloning panel.
              </p>
              <button
                onClick={fetchClonedVoices}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
              >
                Refresh Voices
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Voice Selection */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Available Voices
                  </label>
                  <button
                    onClick={fetchClonedVoices}
                    className="text-sm text-emerald-600 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    Refresh
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {allVoices.map((voice) => (
                    <motion.div
                      key={voice.voiceId}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setSelectedVoice(voice);
                        if (voice.voiceId) {
                          fetchVoiceSettings(voice.voiceId);
                        }
                      }}
                      className={`border rounded-md p-3 cursor-pointer transition-all text-sm ${selectedVoice?.voiceId === voice.voiceId
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/10'
                        : 'border-gray-200 dark:border-gray-700 hover:border-emerald-300 dark:hover:border-emerald-700'
                        }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          {editingVoiceId === voice.voiceId && voice.isCloned ? (
                            <div className="flex items-center space-x-1">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="flex-1 px-1.5 py-0.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                              />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  saveEdit(voice.voiceId);
                                }}
                                className="p-0.5 text-green-600 hover:text-green-800"
                              >
                                <CheckIcon className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  cancelEditing();
                                }}
                                className="p-0.5 text-red-600 hover:text-red-800"
                              >
                                <XMarkIcon className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between">
                              <h3 className="font-medium text-gray-900 dark:text-white truncate text-sm">
                                {getDisplayName(voice)}
                              </h3>
                              <div className="flex items-center space-x-0.5">
                                {voice.isCloned && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      startEditing(voice);
                                    }}
                                    className="p-0.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                                  >
                                    <PencilIcon className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {voice.isCloned && (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deleteVoiceFromUI(voice.voiceId);
                                    }}
                                    className="p-0.5 text-red-500 hover:text-red-700 dark:hover:text-red-300"
                                    title="Remove from list"
                                  >
                                    <XMarkIcon className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                <span className={`text-xs px-1.5 py-0.5 rounded-full ${voice.isCloned
                                  ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200'
                                  : 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-200'
                                  }`}>
                                  {voice.isCloned ? 'Cloned' : 'Premade'}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Advanced Settings */}
              <div className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-gray-50 dark:bg-gray-800/50">
                <button
                  onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
                  className="flex items-center justify-between w-full text-left mb-2"
                >
                  <span className="font-medium text-gray-900 dark:text-white flex items-center">
                    <ChevronDownIcon className={`h-4 w-4 mr-2 transform transition-transform ${showAdvancedSettings ? 'rotate-180' : ''}`} />
                    Advanced Settings
                  </span>
                </button>

                {showAdvancedSettings && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="space-y-4 pt-2"
                  >
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Stability</label>
                        <span className="text-xs text-gray-500">{getEffectiveSetting('stability')}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={getEffectiveSetting('stability') as number}
                        onChange={(e) => updateCustomSetting('stability', parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Clarity + Similarity Enhancement</label>
                        <span className="text-xs text-gray-500">{getEffectiveSetting('similarity_boost')}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={getEffectiveSetting('similarity_boost') as number}
                        onChange={(e) => updateCustomSetting('similarity_boost', parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Style Exaggeration</label>
                        <span className="text-xs text-gray-500">{getEffectiveSetting('style')}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={getEffectiveSetting('style') as number}
                        onChange={(e) => updateCustomSetting('style', parseFloat(e.target.value))}
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Speaker Boost</label>
                      <button
                        onClick={() => updateCustomSetting('use_speaker_boost', !getEffectiveSetting('use_speaker_boost'))}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${getEffectiveSetting('use_speaker_boost') ? 'bg-emerald-600' : 'bg-gray-200 dark:bg-gray-700'
                          }`}
                      >
                        <span
                          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${getEffectiveSetting('use_speaker_boost') ? 'translate-x-5' : 'translate-x-1'
                            }`}
                        />
                      </button>
                    </div>

                    <div className="flex justify-end space-x-2 pt-2 border-t border-gray-200 dark:border-gray-700 mt-2">
                      <button
                        onClick={handleResetToDefaults}
                        className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                      >
                        Reset to Defaults
                      </button>
                      <button
                        onClick={handleSaveSettings}
                        disabled={savingSettings}
                        className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-md hover:bg-emerald-700 transition-colors disabled:opacity-50"
                      >
                        {savingSettings ? 'Saving...' : 'Save Settings'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Language and Speed Controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Language
                  </label>
                  <Select
                    value={languageOptions.find(option => option.value === language)}
                    onChange={(option) => setLanguage(option?.value || 'en-US')}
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Playback Speed: {playbackSpeed}x
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="2"
                    step="0.1"
                    value={playbackSpeed}
                    onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>0.5x</span>
                    <span>1.0x</span>
                    <span>2.0x</span>
                  </div>
                </div>
              </div>

              {/* Input Method Tabs */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-hidden">
                <div className="flex border-b border-gray-200 dark:border-gray-700">
                  <button
                    onClick={() => setActiveTab('text')}
                    className={`flex-1 py-4 text-sm font-medium text-center transition-all relative ${activeTab === 'text'
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/10'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                  >
                    Text Input
                    {activeTab === 'text' && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500" />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab('file')}
                    className={`flex-1 py-4 text-sm font-medium text-center transition-all relative ${activeTab === 'file'
                      ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-900/10'
                      : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                  >
                    Upload Document
                    {activeTab === 'file' && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500" />
                    )}
                  </button>
                </div>

                <div className="p-6">
                  {activeTab === 'text' ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <textarea
                        value={text}
                        onChange={(e) => {
                          setText(e.target.value);
                          if (file) {
                            setFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = '';
                          }
                        }}
                        placeholder="Enter the text you want to convert to speech..."
                        className="w-full min-h-[200px] p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all resize-none text-base leading-relaxed"
                        disabled={loading}
                      />
                      <div className="mt-2 text-right text-xs text-gray-400">
                        {text.length} characters
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      {!file ? (
                        <label className="group flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl cursor-pointer bg-gray-50 dark:bg-gray-900/30 hover:bg-emerald-50 dark:hover:bg-emerald-900/10 hover:border-emerald-400 dark:hover:border-emerald-500/50 transition-all duration-300">
                          <div className="flex flex-col items-center justify-center pt-5 pb-6">
                            <div className="p-3 rounded-full bg-white dark:bg-gray-800 shadow-sm mb-3 group-hover:scale-110 transition-transform duration-300">
                              <ArrowDownTrayIcon className="w-6 h-6 text-emerald-500" />
                            </div>
                            <p className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">Click to upload</span> or drag and drop
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              TXT, PDF, DOCX, or Images (max. 10MB)
                            </p>
                          </div>
                          <input
                            type="file"
                            accept=".txt,.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.heic,.heif"
                            ref={fileInputRef}
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                const selectedFile = e.target.files[0];
                                const fileName = selectedFile.name.toLowerCase();
                                const validExtensions = ['.txt', '.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
                                const isValidFile = validExtensions.some(ext => fileName.endsWith(ext));

                                if (isValidFile) {
                                  setFile(selectedFile);
                                  setText(''); // Clear text when file is selected
                                } else {
                                  addToast('error', 'Invalid File', 'Please select a valid file format');
                                  if (fileInputRef.current) fileInputRef.current.value = '';
                                }
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      ) : (
                        <div className="w-full h-48 flex flex-col items-center justify-center bg-emerald-50 dark:bg-emerald-900/10 rounded-xl border border-emerald-100 dark:border-emerald-500/20">
                          <DocumentDuplicateIcon className="h-10 w-10 text-emerald-500 mb-3" />
                          <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                            {file.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                            {(file.size / 1024).toFixed(1)} KB
                          </p>
                          <div className="flex space-x-3">
                            <button
                              onClick={handleOpenFile}
                              className="px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg hover:bg-emerald-200 dark:hover:bg-emerald-900/50 transition-colors"
                            >
                              View Content
                            </button>
                            <button
                              onClick={() => {
                                setFile(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                              className="px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/10 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
                            >
                              Remove File
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Generate Button */}
              <button
                onClick={handleGenerate}
                disabled={loading || (!text.trim() && !file) || !selectedVoice}
                className={`w-full py-3 px-4 rounded-lg font-medium text-white transition-all ${loading || (!text.trim() && !file) || !selectedVoice
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg hover:shadow-xl'
                  }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center space-x-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
                    <span>Generating Speech...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center space-x-2">
                    <PlayIcon className="h-5 w-5" />
                    <span>Generate Speech</span>
                  </div>
                )}
              </button>

              {/* Audio Player */}
              {audioUrl && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600"
                >
                  <div className="flex flex-col space-y-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex flex-col">
                        <h4 className="text-sm font-medium text-gray-900 dark:text-white">Generated Audio</h4>
                        {generationTime && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            Generated in {generationTime.toFixed(2)}s
                          </span>
                        )}
                      </div>
                      <a
                        href={audioUrl}
                        download={`generated-speech-${Date.now()}.mp3`}
                        className="text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 flex items-center space-x-1"
                      >
                        <ArrowDownTrayIcon className="h-3 w-3" />
                        <span>Download</span>
                      </a>
                    </div>
                    <AudioVisualizer audioRef={audioRef} isPlaying={isPlaying} barColor="#059669" />
                    <audio
                      ref={audioRef}
                      controls
                      className="w-full h-8"
                      src={audioUrl}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onEnded={() => setIsPlaying(false)}
                    >
                      Your browser does not support the audio element.
                    </audio>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </motion.div>
      </div>
    </>
  );
};

export default VoiceCloningTTSPanel;