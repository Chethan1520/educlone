import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DocumentDuplicateIcon,
  MicrophoneIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  PlayIcon,
  PauseIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { voiceCloningAPI } from '../../services/api';
import { AudioRecorder } from './AudioRecorder';
import { CardSkeleton } from '../Common/LoadingSpinner';

interface VoiceCloningPanelProps {
  setActiveTab?: (tab: string) => void;
}

export const VoiceCloningPanel: React.FC<VoiceCloningPanelProps> = ({ setActiveTab }) => {
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [cloning, setCloning] = useState<boolean>(false);
  const [customName, setCustomName] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showRecorder, setShowRecorder] = useState<boolean>(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Cleanup effect for any ongoing operations
  useEffect(() => {
    return () => {
      // Clean up audio URL if it exists
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const handleVoiceClone = async (file: File): Promise<void> => {
    setCloning(true);
    setError(null);
    try {
      const result = await voiceCloningAPI.cloneVoice(file, customName || null);
      setVoiceId(result.voice_id);
    } catch (error) {
      console.error('Voice cloning failed:', error);
      if (error instanceof Error) {
        // Provide specific guidance for common audio file issues
        let errorMessage = error.message || 'Failed to clone voice. Please try again.';

        if (errorMessage.includes('severely corrupted') ||
          errorMessage.includes('Invalid argument') ||
          errorMessage.includes('inaccessible') ||
          errorMessage.includes('cannot be converted') ||
          errorMessage.includes('Invalid data found when processing input') ||
          errorMessage.includes('deeply corrupted file') ||
          errorMessage.includes('End of file')) {
          errorMessage = `${errorMessage} This file is too corrupted to process. Please use a different audio file or record a new sample using our recording tool.`;
        } else if (errorMessage.includes('corrupted') ||
          errorMessage.includes('misdetection possible') ||
          errorMessage.includes('Failed to read frame size')) {
          errorMessage = `${errorMessage} For best results, try converting your audio to WAV format or use a different audio file.`;
        } else if (errorMessage.includes('validation failed')) {
          errorMessage = `${errorMessage} The file format may not be supported or the file may be damaged. Try using a WAV format file or our built-in recorder.`;
        }

        setError(errorMessage);
      } else {
        setError('Failed to clone voice. Please try again.');
      }
    } finally {
      setCloning(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file) {
      // Set the file for preview
      setAudioFile(file);
      // Create URL for audio preview
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
      // Clear any previous errors when selecting a new file
      setError(null);
    }
  };

  const handleRecordingComplete = (blob: Blob): void => {
    // Create a File object from the blob
    const file = new File([blob], `recording-${Date.now()}.wav`, { type: 'audio/wav' });
    setAudioFile(file);
    // Create URL for audio preview
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    setShowRecorder(false);
    // Clear any previous errors when recording a new file
    setError(null);
  };

  const handleCancelRecording = (): void => {
    setShowRecorder(false);
  };

  const handleClearAudio = (): void => {
    setAudioFile(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    // Clear any errors when clearing the audio
    setError(null);
  };

  const handleCloneVoice = (): void => {
    if (audioFile) {
      void handleVoiceClone(audioFile);
    }
  };

  const togglePlayback = (): void => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch((error) => {
          console.error('Error playing audio:', error);
          setError('Failed to play audio preview. The file may be corrupted or in an unsupported format. Try recording a new sample.');
        });
      }
    }
  };

  const handleAudioEnded = (): void => {
    setIsPlaying(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
          className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-lg"
        >
          <DocumentDuplicateIcon className="h-8 w-8 text-white" />
        </motion.div>
        <div>
          <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">Voice Cloning</h2>
          <p className="text-neutral-600 dark:text-neutral-400">Create your personalized AI voice</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 glass"
      >
        {/* Custom Voice Name Input */}
        <div className="mb-6">
          <label htmlFor="voiceName" className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">
            Voice Name (Optional)
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MicrophoneIcon className="h-5 w-5 text-neutral-400" />
            </div>
            <input
              type="text"
              id="voiceName"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Enter a name for your cloned voice"
              className="input pl-10 focus:ring-2 focus:ring-emerald-500"
              aria-describedby="voiceNameHelp"
            />
          </div>
          <p id="voiceNameHelp" className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
            Give your cloned voice a custom name for easier identification
          </p>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              className="mb-6 p-4 bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800 rounded-xl backdrop-blur-sm"
            >
              <div className="flex items-center space-x-2">
                <ExclamationTriangleIcon className="h-5 w-5 text-danger-500" />
                <span className="text-danger-700 dark:text-danger-300 font-medium">Error</span>
              </div>
              <p className="mt-2 text-danger-700 dark:text-danger-300 text-sm">{error}</p>
              {(error.includes('severely corrupted') ||
                error.includes('Invalid argument') ||
                error.includes('inaccessible') ||
                error.includes('cannot be converted') ||
                error.includes('Invalid data found when processing input') ||
                error.includes('deeply corrupted file') ||
                error.includes('End of file')) && (
                  <div className="mt-3 p-3 bg-warning-50 dark:bg-warning-900/20 rounded-lg border border-warning-200 dark:border-warning-800 backdrop-blur-sm">
                    <div className="flex items-start space-x-2">
                      <InformationCircleIcon className="h-5 w-5 text-warning-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-warning-800 dark:text-warning-200 font-medium">Recommendation</p>
                        <p className="text-warning-700 dark:text-warning-300 text-sm mt-1">
                          Try recording a new sample using our built-in recorder for best results.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Audio Preview Section */}
        <AnimatePresence>
          {audioFile && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-5 bg-gradient-to-br from-primary-500/5 to-accent-500/5 dark:from-primary-900/10 dark:to-accent-900/10 rounded-2xl border border-primary-200/50 dark:border-primary-700/30 backdrop-blur-sm"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                    </svg>
                    <span className="font-medium text-neutral-900 dark:text-white">Audio Preview</span>
                  </div>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400 truncate">
                    {audioFile.name}
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={togglePlayback}
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-primary-600 hover:bg-primary-700 text-white shadow-md transition-all duration-300 hover:shadow-lg"
                  >
                    {isPlaying ? (
                      <PauseIcon className="h-5 w-5" />
                    ) : (
                      <PlayIcon className="h-5 w-5" />
                    )}
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleClearAudio}
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-neutral-200 hover:bg-neutral-300 dark:bg-neutral-700 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-300 shadow-md transition-all duration-300 hover:shadow-lg"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </motion.button>
                </div>
              </div>

              <audio
                ref={audioRef}
                src={audioUrl || undefined}
                onEnded={handleAudioEnded}
                className="hidden"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Audio Input Options */}
        {!audioFile && !showRecorder && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <motion.label
              whileHover={{ scale: 1.02, y: -5 }}
              whileTap={{ scale: 0.98 }}
              className="flex flex-col items-center justify-center p-6 bg-gradient-to-br from-primary-500/10 to-accent-500/10 rounded-xl border-2 border-dashed border-primary-300 dark:border-primary-700/50 cursor-pointer transition-all hover:shadow-md backdrop-blur-sm group"
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="audio/*"
                className="hidden"
              />
              <div className="flex flex-col items-center justify-center text-center">
                <div className="p-3 rounded-full bg-primary-100 dark:bg-primary-900/50 mb-3 group-hover:bg-primary-200 dark:group-hover:bg-primary-800 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-primary-600 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-1">Upload Audio</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  Select an audio file from your device
                </p>
              </div>
            </motion.label>

            <motion.button
              whileHover={{ scale: 1.02, y: -5 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowRecorder(true)}
              className="flex flex-col items-center justify-center p-6 bg-gradient-to-br from-accent-500/10 to-secondary-500/10 rounded-xl border-2 border-dashed border-accent-300 dark:border-accent-700/50 cursor-pointer transition-all hover:shadow-md backdrop-blur-sm group"
            >
              <div className="flex flex-col items-center justify-center text-center">
                <div className="p-3 rounded-full bg-accent-100 dark:bg-accent-900/50 mb-3 group-hover:bg-accent-200 dark:group-hover:bg-accent-800 transition-colors">
                  <MicrophoneIcon className="h-8 w-8 text-accent-600 dark:text-accent-400" />
                </div>
                <h3 className="text-lg font-semibold text-neutral-900 dark:text-white mb-1">Record Audio</h3>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  Record directly using your microphone
                </p>
              </div>
            </motion.button>
          </motion.div>
        )}

        {/* Audio Recorder */}
        <AnimatePresence>
          {showRecorder && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="mb-6"
            >
              <AudioRecorder
                onRecordingComplete={handleRecordingComplete}
                onCancel={handleCancelRecording}
                onError={(error) => setError(error)}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Clone Voice Button */}
        <AnimatePresence>
          {audioFile && !cloning && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex justify-center"
            >
              <motion.button
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleCloneVoice}
                className="px-8 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all flex items-center space-x-2 group"
              >
                <DocumentDuplicateIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span>Clone Voice</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading State */}
        <AnimatePresence>
          {cloning && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center py-8"
            >
              <CardSkeleton />
              <p className="mt-6 text-lg font-medium text-neutral-900 dark:text-white text-center">Cloning your voice...</p>
              <p className="text-neutral-600 dark:text-neutral-400 text-center">This may take a few moments</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success State */}
        <AnimatePresence>
          {voiceId && !cloning && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="p-6 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 rounded-xl border border-emerald-200 dark:border-emerald-800/50 text-center backdrop-blur-sm"
            >
              <div className="flex justify-center mb-4">
                <div className="p-3 rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <h3 className="text-xl font-bold text-emerald-800 dark:text-emerald-200 mb-2">Voice Cloned Successfully!</h3>
              <p className="text-emerald-700 dark:text-emerald-300 mb-4">
                Your voice has been cloned and is ready to use.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setVoiceId(null);
                    handleClearAudio();
                  }}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
                >
                  Clone Another Voice
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setActiveTab && setActiveTab('voice-cloning-tts')}
                  className="px-5 py-2.5 bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-emerald-600 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700 rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
                >
                  Use Cloned Voice
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};