import { sttAPI } from '../../services/api';
import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MicrophoneIcon, DocumentArrowUpIcon, XMarkIcon, PlayIcon, PauseIcon, ClipboardDocumentIcon, ClipboardDocumentCheckIcon } from '@heroicons/react/24/outline';
import { AudioRecorder } from './AudioRecorder';

export const STTPanel: React.FC = () => {
  const [transcript, setTranscript] = useState('');
  const [timestamps, setTimestamps] = useState<any>(null);
  const [diarizedTranscript, setDiarizedTranscript] = useState<any>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRecorder, setShowRecorder] = useState(false);
  const [recordingPreviewUrl, setRecordingPreviewUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null); // Add success message state
  const [generationTime, setGenerationTime] = useState<number | null>(null);

  const [languageType, setLanguageType] = useState<'Indian' | 'IndianToEnglish' | 'International'>('Indian');

  const [translatedTranscript, setTranslatedTranscript] = useState<string | null>(null);
  const [translatedLang, setTranslatedLang] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recordingPreviewRef = useRef<HTMLAudioElement>(null);
  const filePreviewRef = useRef<HTMLAudioElement>(null);

  // Clean up URLs on unmount
  useEffect(() => {
    return () => {
      if (recordingPreviewUrl) {
        URL.revokeObjectURL(recordingPreviewUrl);
      }
    };
  }, [recordingPreviewUrl]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // If it's a video file and International language is selected, we'll still accept it
      // The backend should handle video file processing
      setAudioFile(file);
      // Clear recording preview if exists
      if (recordingPreviewUrl) {
        URL.revokeObjectURL(recordingPreviewUrl);
        setRecordingPreviewUrl(null);
      }
      // Reset playing state
      setIsPlaying(false);
    }
  };

  // Add this function for audio preview of uploaded files
  const toggleFilePreview = (): void => {
    if (filePreviewRef.current && audioFile) {
      if (isPlaying) {
        filePreviewRef.current.pause();
        setIsPlaying(false);
      } else {
        // Create a URL for the file if one doesn't exist
        if (!filePreviewRef.current.src) {
          const url = URL.createObjectURL(audioFile);
          filePreviewRef.current.src = url;
        }
        filePreviewRef.current.play().then(() => {
          setIsPlaying(true);
        }).catch((error) => {
          console.error('Error playing audio:', error);
        });
      }
    }
  };

  const handleFilePreviewEnded = (): void => {
    setIsPlaying(false);
    if (filePreviewRef.current) {
      filePreviewRef.current.currentTime = 0;
    }
  };

  const handleRecordingComplete = (blob: Blob): void => {
    const file = new File([blob], 'recording.wav', { type: 'audio/wav' });
    setAudioFile(file);
    setShowRecorder(false);

    const url = URL.createObjectURL(blob);
    setRecordingPreviewUrl(url);
  };

  const handleRecordingCancel = (): void => {
    setShowRecorder(false);
  };

  const handleRecordingError = (errorMessage: string): void => {
    console.error('Recording error:', errorMessage);
    setShowRecorder(false);
  };

  const clearRecordingPreview = (): void => {
    if (recordingPreviewUrl) {
      URL.revokeObjectURL(recordingPreviewUrl);
      setRecordingPreviewUrl(null);
    }
    setAudioFile(null);
  };

  const playRecordingPreview = (): void => {
    if (recordingPreviewRef.current && recordingPreviewUrl) {
      recordingPreviewRef.current.play().catch((error) => {
        console.error('Error playing recording preview:', error);
      });
    }
  };

  const handleTranscribe = async () => {
    if (!audioFile) return;

    setLoading(true);
    setCopied(false); // Reset copy state when new transcription starts
    setSuccessMessage(null); // Clear any previous success message
    setGenerationTime(null);
    const startTime = performance.now();
    try {
      const formData = new FormData();
      formData.append('audio', audioFile);

      if (languageType === 'IndianToEnglish') {
        const result = await sttAPI.transcribeTranslate(formData);
        setTranslatedTranscript(result.transcript || '');
        setTranslatedLang(result.language_code || null);
        setTimestamps(result.timestamps || null);
        setDiarizedTranscript(result.diarized_transcript || null);
      } else {
        formData.append('engine', languageType === 'Indian' ? 'sarvam' : 'elevenlabs');
        formData.append('languageType', languageType);
        const result = await sttAPI.transcribeAudio(formData);
        setTranscript(result.transcript || '');
        setTimestamps(result.timestamps || null);
        setDiarizedTranscript(result.diarized_transcript || null);
        setDetectedLanguage(result.language_code || null);
      }

      // Show success message
      const endTime = performance.now();
      setGenerationTime((endTime - startTime) / 1000);
      setSuccessMessage('Transcribed successfully!');
      setTimeout(() => setSuccessMessage(null), 3000); // Hide after 3 seconds
    } catch (error) {
      console.error('Transcription failed:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add copy to clipboard function
  const copyToClipboard = () => {
    const textToCopy = translatedTranscript || transcript;
    if (textToCopy) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000); // Reset after 2 seconds
      }).catch(err => {
        console.error('Failed to copy text: ', err);
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Success Message Popup */}
      {successMessage && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50"
        >
          <div className="bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg">
            {successMessage}
          </div>
        </motion.div>
      )}

      <div className="flex items-center space-x-3 mb-6">
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.9 }}
          className="p-3 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 shadow-lg"
        >
          <MicrophoneIcon className="h-8 w-8 text-white" />
        </motion.div>
        <div>
          <h2 className="text-3xl font-bold text-neutral-900 dark:text-white">Speech-to-Text</h2>
          <p className="text-neutral-600 dark:text-neutral-400">Convert speech to text with high accuracy</p>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 glass"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-3">
                Language Type
              </label>
              <div className="flex flex-wrap gap-3 mb-6">
                {[
                  { label: 'Indian', value: 'Indian' },
                  { label: 'Indian to English', value: 'IndianToEnglish' },
                  { label: 'International', value: 'International' }
                ].map((btn) => (
                  <motion.button
                    key={btn.value}
                    onClick={() => {
                      setLanguageType(btn.value as typeof languageType);
                      setTranscript('');
                      setTranslatedTranscript(null);
                      setTimestamps(null);
                      setDiarizedTranscript(null);
                      setDetectedLanguage(null);
                      setTranslatedLang(null);
                    }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className={`px-4 py-2.5 rounded-xl font-semibold transition-all ${languageType === btn.value
                      ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white shadow-lg hover:shadow-xl'
                      : 'bg-neutral-100 dark:bg-neutral-700/50 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-600/50'
                      }`}
                  >
                    {btn.label}
                  </motion.button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-3">
                Audio Input
              </label>
              <div className="space-y-4">
                <motion.button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={showRecorder}
                  whileHover={{ scale: !showRecorder ? 1.02 : 1 }}
                  whileTap={{ scale: !showRecorder ? 0.98 : 1 }}
                  className={`w-full flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed transition-all ${showRecorder
                    ? 'border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 cursor-not-allowed'
                    : 'border-primary-300 dark:border-primary-700/50 bg-gradient-to-br from-primary-500/10 to-accent-500/10 hover:shadow-md cursor-pointer'
                    }`}
                >
                  <DocumentArrowUpIcon className={`h-10 w-10 mb-3 ${showRecorder
                    ? 'text-neutral-400 dark:text-neutral-600'
                    : 'text-primary-600 dark:text-primary-400'
                    }`} />
                  <span className={`text-lg font-semibold ${showRecorder
                    ? 'text-neutral-500 dark:text-neutral-500'
                    : 'text-neutral-900 dark:text-white'
                    }`}>
                    {languageType === 'International' ? 'Upload Audio/Video File' : 'Upload Audio File'}
                  </span>
                  <span className={`text-sm mt-1 ${showRecorder
                    ? 'text-neutral-400 dark:text-neutral-600'
                    : 'text-neutral-600 dark:text-neutral-400'
                    }`}>
                    {languageType === 'International'
                      ? 'Supports MP3, WAV, M4A, MP4, MOV files'
                      : 'Supports MP3, WAV, M4A files'}
                  </span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept={languageType === 'International' ? 'audio/*,video/*' : 'audio/*'}
                    className="hidden"
                    disabled={showRecorder}
                  />
                </motion.button>

                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-neutral-300 dark:border-neutral-700"></div>
                  <span className="flex-shrink mx-4 text-neutral-500 dark:text-neutral-400 text-sm font-medium">OR</span>
                  <div className="flex-grow border-t border-neutral-300 dark:border-neutral-700"></div>
                </div>

                <motion.button
                  onClick={() => setShowRecorder(true)}
                  disabled={!!audioFile}
                  whileHover={{ scale: !audioFile ? 1.02 : 1 }}
                  whileTap={{ scale: !audioFile ? 0.98 : 1 }}
                  className={`w-full flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed transition-all ${audioFile
                    ? 'border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 cursor-not-allowed'
                    : 'border-accent-300 dark:border-accent-700/50 bg-gradient-to-br from-accent-500/10 to-secondary-500/10 hover:shadow-md cursor-pointer'
                    }`}
                >
                  <MicrophoneIcon className={`h-10 w-10 mb-3 ${audioFile
                    ? 'text-neutral-400 dark:text-neutral-600'
                    : 'text-accent-600 dark:text-accent-400'
                    }`} />
                  <span className={`text-lg font-semibold ${audioFile
                    ? 'text-neutral-500 dark:text-neutral-500'
                    : 'text-neutral-900 dark:text-white'
                    }`}>
                    Record Audio
                  </span>
                  <span className={`text-sm mt-1 ${audioFile
                    ? 'text-neutral-400 dark:text-neutral-600'
                    : 'text-neutral-600 dark:text-neutral-400'
                    }`}>
                    Record directly using your microphone
                  </span>
                </motion.button>
              </div>
            </div>

            {/* Audio Preview */}
            {(audioFile || recordingPreviewUrl) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 bg-gradient-to-br from-primary-50 to-accent-50 dark:from-neutral-800 dark:to-neutral-800/80 rounded-xl border border-primary-200 dark:border-neutral-700"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-neutral-900 dark:text-white">Audio Preview</h3>
                  <button
                    onClick={clearRecordingPreview}
                    className="p-1.5 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-700"
                  >
                    <XMarkIcon className="h-5 w-5 text-neutral-500 dark:text-neutral-400" />
                  </button>
                </div>
                <div className="flex items-center space-x-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={audioFile ? toggleFilePreview : playRecordingPreview}
                    className="flex items-center justify-center w-12 h-12 rounded-full bg-primary-600 hover:bg-primary-700 text-white shadow-md"
                  >
                    {isPlaying ? (
                      <PauseIcon className="h-6 w-6" />
                    ) : (
                      <PlayIcon className="h-6 w-6" />
                    )}
                  </motion.button>
                  <div className="flex-1">
                    <p className="font-medium text-neutral-900 dark:text-white truncate">
                      {audioFile?.name || 'Recording Preview'}
                    </p>
                    <p className="text-sm text-neutral-600 dark:text-neutral-400">
                      {audioFile ? `${(audioFile.size / 1024 / 1024).toFixed(2)} MB` : 'Recorded audio'}
                    </p>
                    {audioFile && audioFile.type.startsWith('video/') && (
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                        Video file (audio will be extracted)
                      </p>
                    )}
                  </div>
                </div>
                <audio
                  ref={audioFile ? filePreviewRef : recordingPreviewRef}
                  onEnded={audioFile ? handleFilePreviewEnded : undefined}
                  className="hidden"
                />
              </motion.div>
            )}

            {/* Recorder Component */}
            {showRecorder && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4"
              >
                <AudioRecorder
                  onRecordingComplete={handleRecordingComplete}
                  onCancel={handleRecordingCancel}
                  onError={handleRecordingError}
                />
              </motion.div>
            )}
          </div>

          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold text-neutral-900 dark:text-white">Transcription</h3>
              <motion.button
                onClick={handleTranscribe}
                disabled={loading || !audioFile}
                whileHover={{ scale: (!loading && audioFile) ? 1.02 : 1 }}
                whileTap={{ scale: (!loading && audioFile) ? 0.98 : 1 }}
                className={`px-5 py-2.5 rounded-xl font-semibold transition-all shadow-md ${loading || !audioFile
                  ? 'bg-neutral-200 dark:bg-neutral-700/50 text-neutral-500 dark:text-neutral-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:shadow-lg hover:from-purple-700 hover:to-indigo-700'
                  }`}
              >
                {loading ? 'Transcribing...' : 'Transcribe Audio'}
              </motion.button>
            </div>

            {/* Loading State */}
            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <div className="relative mb-4">
                  <div className="w-16 h-16 border-4 border-purple-200 dark:border-purple-900 rounded-full animate-spin border-t-purple-600 dark:border-t-purple-400"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <MicrophoneIcon className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                  </div>
                </div>
                <p className="text-lg font-medium text-neutral-900 dark:text-white">Transcribing your audio...</p>
                <p className="text-neutral-600 dark:text-neutral-400">This may take a few moments</p>
              </motion.div>
            )}

            {/* Transcription Results */}
            {!loading && (transcript || translatedTranscript) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Detected Language */}
                {(detectedLanguage || translatedLang) && (
                  <div className="flex items-center p-3 bg-blue-50/50 dark:bg-blue-900/20 rounded-xl border border-blue-200/50 dark:border-blue-800/50 backdrop-blur-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-600 dark:text-blue-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
                    </svg>
                    <span className="text-blue-800 dark:text-blue-200 font-medium">
                      {languageType === 'IndianToEnglish'
                        ? `Translated from ${translatedLang || 'detected language'} to English`
                        : `Detected language: ${detectedLanguage || translatedLang}`}
                    </span>
                  </div>
                )}

                {/* Main Transcript */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-medium text-neutral-700 dark:text-neutral-300">
                      {languageType === 'IndianToEnglish' ? 'Translated Text' : 'Transcribed Text'}
                      {generationTime && (
                        <span className="ml-2 text-xs font-normal text-neutral-500">
                          ({generationTime.toFixed(2)}s)
                        </span>
                      )}
                    </h4>
                    <button
                      onClick={copyToClipboard}
                      disabled={!transcript && !translatedTranscript}
                      className={`flex items-center space-x-1 px-3 py-1 rounded-md text-sm font-medium transition-colors ${copied
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                        : 'bg-neutral-100 dark:bg-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-300'
                        }`}
                    >
                      {copied ? (
                        <>
                          <ClipboardDocumentCheckIcon className="h-4 w-4" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <ClipboardDocumentIcon className="h-4 w-4" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-4 bg-white/40 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-700/50 shadow-sm backdrop-blur-sm">
                    <p className="text-neutral-900 dark:text-white whitespace-pre-wrap">
                      {translatedTranscript || transcript}
                    </p>
                  </div>
                </div>

                {/* Diarized Transcript */}
                {diarizedTranscript && (
                  <div>
                    <h4 className="font-medium text-neutral-700 dark:text-neutral-300 mb-2">Speaker Detection</h4>
                    <div className="p-4 bg-white/40 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-700/50 shadow-sm backdrop-blur-sm">
                      <div className="space-y-3">
                        {diarizedTranscript.map((segment: any, index: number) => (
                          <div key={index} className="flex">
                            <span className="font-semibold text-purple-600 dark:text-purple-400 mr-2">
                              Speaker {segment.speaker}:
                            </span>
                            <span className="text-neutral-900 dark:text-white">{segment.text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Timestamps */}
                {timestamps && (
                  <div>
                    <h4 className="font-medium text-neutral-700 dark:text-neutral-300 mb-2">Word Timestamps</h4>
                    <div className="p-4 bg-white/40 dark:bg-slate-800/40 rounded-xl border border-slate-200/50 dark:border-slate-700/50 shadow-sm max-h-60 overflow-y-auto backdrop-blur-sm">
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div className="font-semibold text-neutral-700 dark:text-neutral-300">Word</div>
                        <div className="font-semibold text-neutral-700 dark:text-neutral-300">Start (s)</div>
                        <div className="font-semibold text-neutral-700 dark:text-neutral-300">End (s)</div>
                        {timestamps.map((timestamp: any, index: number) => (
                          <React.Fragment key={index}>
                            <div className="text-neutral-900 dark:text-white">{timestamp.word}</div>
                            <div className="text-neutral-900 dark:text-white">{timestamp.start.toFixed(2)}</div>
                            <div className="text-neutral-900 dark:text-white">{timestamp.end.toFixed(2)}</div>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* Empty State */}
            {!loading && !transcript && !translatedTranscript && (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="p-4 rounded-full bg-purple-100 dark:bg-purple-900/30 mb-4">
                  <MicrophoneIcon className="h-10 w-10 text-purple-600 dark:text-purple-400" />
                </div>
                <h3 className="text-xl font-semibold text-neutral-900 dark:text-white mb-2">No Transcription Yet</h3>
                <p className="text-neutral-600 dark:text-neutral-400 max-w-md">
                  Upload an audio file or record audio to get started with speech-to-text conversion.
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};