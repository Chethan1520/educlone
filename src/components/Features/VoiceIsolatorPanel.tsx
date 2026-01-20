import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowsRightLeftIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  PlayIcon,
  PauseIcon,
  MicrophoneIcon
} from '@heroicons/react/24/outline';
import { isolateVoiceWithElevenLabs } from '../../services/api';
import { useToast } from '../../contexts/ToastContext';
import { AudioRecorder } from './AudioRecorder';

export const VoiceIsolatorPanel: React.FC = () => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [customFilename, setCustomFilename] = useState<string>(''); // Add this state
  const [isolating, setIsolating] = useState<boolean>(false);
  const [isolatedAudioUrl, setIsolatedAudioUrl] = useState<string | null>(null);
  const [fileIsPlaying, setFileIsPlaying] = useState<boolean>(false);
  const [isolatedIsPlaying, setIsolatedIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [showRecorder, setShowRecorder] = useState<boolean>(false);
  const [recordingPreviewUrl, setRecordingPreviewUrl] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Separate refs for uploaded file preview and isolated audio to avoid clashes
  const fileAudioRef = useRef<HTMLAudioElement>(null);
  const isolatedAudioRef = useRef<HTMLAudioElement>(null);
  const recordingPreviewRef = useRef<HTMLAudioElement>(null);
  const { addToast } = useToast();
  
  // Clean up URLs on unmount
  useEffect(() => {
    return () => {
      if (isolatedAudioUrl) {
        URL.revokeObjectURL(isolatedAudioUrl);
      }
      if (recordingPreviewUrl) {
        URL.revokeObjectURL(recordingPreviewUrl);
      }
    };
  }, [isolatedAudioUrl, recordingPreviewUrl]);
  
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file extension - ElevenLabs has specific requirements
      const validExtensions = [
        '.aac', '.aiff', '.ogg', '.mp3', '.opus', '.wav', '.flac', '.m4a',
        '.mp4', '.avi', '.mkv', '.mov', '.wmv', '.flv', '.webm', '.mpeg', '.3gpp'
      ];
      
      const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!fileExtension || !validExtensions.includes(fileExtension)) {
        setError(`File extension ${fileExtension} is not supported. Please rename your file to use a supported extension: ${validExtensions.join(', ')}`);
        return;
      }

      // Validate file type
      const validTypes = [
        'audio/aac', 'audio/aiff', 'audio/ogg', 'audio/mpeg', 'audio/mp3', 'audio/opus', 
        'audio/wav', 'audio/flac', 'audio/mp4', 'audio/x-m4a',
        'video/mp4', 'video/avi', 'video/x-msvideo', 'video/x-matroska', 'video/quicktime', 
        'video/mov', 'video/x-ms-wmv', 'video/flv', 'video/webm', 'video/mpeg', 'video/3gpp'
      ];
      
      if (!validTypes.includes(file.type)) {
        setError('Invalid file type. Please upload an audio or video file with a supported extension.');
        return;
      }
      
      // Validate file size (max 500MB)
      const maxSize = 500 * 1024 * 1024; // 500MB in bytes
      if (file.size > maxSize) {
        setError('File too large. Maximum file size is 500MB.');
        return;
      }
      
  setAudioFile(file);
  setError(null);
      if (isolatedAudioUrl) {
        URL.revokeObjectURL(isolatedAudioUrl);
        setIsolatedAudioUrl(null);
      }
    }
  };

  const handleIsolateVoice = async (): Promise<void> => {
    if (!audioFile) return;
    
    setIsolating(true);
    setError(null);
    
    try {
      // Pass the custom filename to the API function
      const isolatedAudioBlob = await isolateVoiceWithElevenLabs(audioFile, customFilename);
      const url = URL.createObjectURL(isolatedAudioBlob);
    setIsolatedAudioUrl(url);
      	// reset playback metadata for new asset
      	setCurrentTime(0);
      	setDuration(0);
      	addToast('success', 'Voice Isolated', 'Isolated audio is ready', 3000);
      	// Notify other components to refresh audio/history lists
      	try { window.dispatchEvent(new CustomEvent('audio-updated')); } catch(e) {}
    } catch (error) {
      console.error('Voice isolation failed:', error);
      let errorMessage = 'Failed to isolate voice. Please try again.';
      
      if (error instanceof Error) {
        // Check for specific error messages
        if (error.message.includes('File extension')) {
          errorMessage = error.message;
        } else if (error.message.includes('Invalid file')) {
          errorMessage = error.message;
        } else if (error.message.includes('File too large')) {
          errorMessage = 'File too large. Maximum file size is 500MB.';
        } else if (error.message.includes('API key')) {
          errorMessage = 'Service configuration error. Please contact support.';
        } else if (error.message.includes('API Error (400)')) {
          errorMessage = 'Invalid request to voice isolation service. Please check your file and try again.';
        } else if (error.message.includes('API Error')) {
          errorMessage = 'Voice isolation service error. Please try again later.';
        } else if (error.message.includes('Failed to isolate voice')) {
          errorMessage = 'Voice isolation failed. Please check your file and try again.';
        } else {
          errorMessage = error.message;
        }
      }
      
      setError(errorMessage);
    } finally {
    setIsolating(false);
    }
  };

  const handleClearAudio = (): void => {
    setAudioFile(null);
    setCustomFilename(''); // Clear custom filename when clearing audio
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (isolatedAudioUrl) {
      URL.revokeObjectURL(isolatedAudioUrl);
      setIsolatedAudioUrl(null);
    }
  setError(null);
  };

  // Add this function for audio preview of uploaded files
  const toggleFilePreview = (): void => {
    if (fileAudioRef.current && audioFile) {
      // if isolated is playing, pause it first
      if (isolatedAudioRef.current && !isolatedAudioRef.current.paused) {
        isolatedAudioRef.current.pause();
        setIsolatedIsPlaying(false);
      }
      if (fileAudioRef.current.paused === false) {
        fileAudioRef.current.pause();
        setFileIsPlaying(false);
      } else {
        if (!fileAudioRef.current.src) {
          const url = URL.createObjectURL(audioFile);
          fileAudioRef.current.src = url;
        }
        fileAudioRef.current.play().then(() => {
          setFileIsPlaying(true);
        }).catch((error) => {
          console.error('Error playing audio:', error);
          setError('Failed to play audio. Please try again.');
          addToast('error', 'Playback Error', 'Failed to play input audio', 3000);
        });
      }
    }
  };

  const handleFilePreviewEnded = (): void => {
    setFileIsPlaying(false);
    if (fileAudioRef.current) {
      fileAudioRef.current.currentTime = 0;
    }
  };

  const togglePlayback = (): void => {
    if (isolatedAudioRef.current && isolatedAudioUrl) {
      // pause file preview if playing
      if (fileAudioRef.current && !fileAudioRef.current.paused) {
        fileAudioRef.current.pause();
        setFileIsPlaying(false);
      }
      if (isolatedAudioRef.current.paused === false) {
        isolatedAudioRef.current.pause();
        setIsolatedIsPlaying(false);
      } else {
        isolatedAudioRef.current.play().then(() => {
          setIsolatedIsPlaying(true);
        }).catch((error) => {
          console.error('Error playing isolated audio:', error);
          setError('Failed to play isolated audio. Please try again.');
          addToast('error', 'Playback Error', 'Failed to play isolated audio', 3000);
        });
      }
    }
  };

  const handleAudioEnded = (): void => {
    setIsolatedIsPlaying(false);
  };

  const handleDownload = (): void => {
    if (!isolatedAudioUrl || !audioFile) return;
    
    // Use custom filename if provided, otherwise use default
    const filename = customFilename || `isolated_${audioFile.name.split('.')[0] || 'audio'}`;
    const a = document.createElement('a');
    a.href = isolatedAudioUrl;
    a.download = `${filename}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Wire up events for file and isolated audio elements
  useEffect(() => {
    const fileEl = fileAudioRef.current;
    if (!fileEl) return;

    const onLoaded = () => setDuration(fileEl.duration || 0);
    const onTime = () => setCurrentTime(fileEl.currentTime || 0);
    const onEnded = () => setFileIsPlaying(false);

    fileEl.addEventListener('loadedmetadata', onLoaded);
    fileEl.addEventListener('timeupdate', onTime);
    fileEl.addEventListener('ended', onEnded);

    return () => {
      fileEl.removeEventListener('loadedmetadata', onLoaded);
      fileEl.removeEventListener('timeupdate', onTime);
      fileEl.removeEventListener('ended', onEnded);
    };
  }, [fileAudioRef.current]);

  useEffect(() => {
    const isoEl = isolatedAudioRef.current;
    if (!isoEl) return;

    const onLoaded = () => setDuration(isoEl.duration || 0);
    const onTime = () => setCurrentTime(isoEl.currentTime || 0);
    const onEnded = () => setIsolatedIsPlaying(false);

    isoEl.addEventListener('loadedmetadata', onLoaded);
    isoEl.addEventListener('timeupdate', onTime);
    isoEl.addEventListener('ended', onEnded);

    return () => {
      isoEl.removeEventListener('loadedmetadata', onLoaded);
      isoEl.removeEventListener('timeupdate', onTime);
      isoEl.removeEventListener('ended', onEnded);
    };
  }, [isolatedAudioRef.current]);

  // Format seconds as mm:ss
  const formatTime = (s: number) => {
    if (!s || isNaN(s)) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  // Small inline progress bar component with seeking
  const ProgressBar: React.FC<{ value: number; max: number; onSeek: (t: number) => void }> = ({ value, max, onSeek }) => {
    const ref = useRef<HTMLDivElement | null>(null);

    const seekAt = (clientX: number) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const t = isFinite(max) && max > 0 ? pos * max : 0;
      onSeek(t);
    };

    const onMouseDown = (e: React.MouseEvent) => {
      seekAt(e.clientX);
      const move = (ev: MouseEvent) => seekAt(ev.clientX);
      const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    };

    const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

    return (
      <div ref={ref} onMouseDown={onMouseDown} className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden cursor-pointer">
        <div className="h-2 bg-blue-500" style={{ width: `${percent}%` }} />
      </div>
    );
  };

  // Apply playback rate to audio elements
  useEffect(() => {
    if (isolatedAudioRef.current) isolatedAudioRef.current.playbackRate = playbackRate;
    if (fileAudioRef.current) fileAudioRef.current.playbackRate = playbackRate;
    if (recordingPreviewRef.current) recordingPreviewRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  // Add these functions for recording handling
  const handleRecordingComplete = (blob: Blob): void => {
    // Create a File object from the blob with a proper extension
    const file = new File([blob], 'recording.wav', { type: 'audio/wav' });
    setAudioFile(file);
    setShowRecorder(false);
    
    // Create a preview URL
    const url = URL.createObjectURL(blob);
    setRecordingPreviewUrl(url);
  setError(null);
    if (isolatedAudioUrl) {
      URL.revokeObjectURL(isolatedAudioUrl);
      setIsolatedAudioUrl(null);
    }
  };

  const handleRecordingCancel = (): void => {
    setShowRecorder(false);
  };

  const handleRecordingError = (errorMessage: string): void => {
    setError(errorMessage);
    setShowRecorder(false);
  };

  // Add this function to clear recording preview
  const clearRecordingPreview = (): void => {
    if (recordingPreviewUrl) {
      URL.revokeObjectURL(recordingPreviewUrl);
      setRecordingPreviewUrl(null);
    }
    setAudioFile(null);
    setCustomFilename(''); // Clear custom filename when clearing recording
  };

  // Add this function to play recording preview
  const playRecordingPreview = (): void => {
    if (recordingPreviewRef.current && recordingPreviewUrl) {
      recordingPreviewRef.current.play().catch((error) => {
        console.error('Error playing recording preview:', error);
        setError('Failed to play recording preview. Please try again.');
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <ArrowsRightLeftIcon className="h-8 w-8 text-blue-600" />
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Voice Isolator</h2>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
      >
        {/* Error Message */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-center space-x-2">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
              <span className="text-red-700 dark:text-red-300 font-medium">Error</span>
            </div>
            <p className="mt-2 text-red-700 dark:text-red-300 text-sm">{error}</p>
          </div>
        )}

        {/* Success is shown via toast popup (like TTS); keep `success` state for internal usage */}

        <div className="space-y-6">
          {/* Audio Preview Section */}
          {audioFile && !isolatedAudioUrl && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Selected Audio File
                </h3>
                <button
                  onClick={handleClearAudio}
                  className="text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400"
                  aria-label="Clear audio"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              <div className="flex items-center space-x-3 mb-3">
                <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {audioFile.name}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  ({(audioFile.size / (1024 * 1024)).toFixed(1)} MB)
                </span>
              </div>
              
              {/* Add custom filename input */}
              <div className="mb-3">
                <label htmlFor="customFilename" className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Custom Output Filename (optional)
                </label>
                <input
                  type="text"
                  id="customFilename"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="Enter custom filename (without extension)"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  If left blank, the output will be named "isolated_[original_filename]"
                </p>
              </div>
              
              {/* Add audio preview controls for uploaded files */}
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <audio 
                      ref={fileAudioRef} 
                      onEnded={handleFilePreviewEnded}
                      onLoadedMetadata={() => { if (fileAudioRef.current) setDuration(fileAudioRef.current.duration || 0); }}
                      onTimeUpdate={() => { if (fileAudioRef.current) setCurrentTime(fileAudioRef.current.currentTime || 0); }}
                      className="hidden"
                    />
                  <button
                    onClick={toggleFilePreview}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-500 hover:bg-blue-600 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label={fileIsPlaying ? "Pause" : "Play"}
                  >
                    {fileIsPlaying ? (
                      <PauseIcon className="h-4 w-4" />
                    ) : (
                      <PlayIcon className="h-4 w-4" />
                    )}
                  </button>
                  <div className="flex-1">
                      <ProgressBar value={currentTime} max={duration} onSeek={(t) => { if (fileAudioRef.current) fileAudioRef.current.currentTime = t; setCurrentTime(t); }} />
                      <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-400">Preview your audio before isolating</div>
              </div>
            </motion.div>
          )}

          {/* Recording Preview Section */}
          {recordingPreviewUrl && !isolatedAudioUrl && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border rounded-lg p-4 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-green-700 dark:text-green-300">
                  Recorded Audio
                </h3>
                <button
                  onClick={clearRecordingPreview}
                  className="text-gray-500 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-400"
                  aria-label="Clear recording"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
              
              {/* Add custom filename input for recording */}
              <div className="mb-3">
                <label htmlFor="customFilenameRecording" className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Custom Output Filename (optional)
                </label>
                <input
                  type="text"
                  id="customFilenameRecording"
                  value={customFilename}
                  onChange={(e) => setCustomFilename(e.target.value)}
                  placeholder="Enter custom filename (without extension)"
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  If left blank, the output will be named "isolated_recording"
                </p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <audio 
                    ref={recordingPreviewRef} 
                    src={recordingPreviewUrl}
                    onLoadedMetadata={() => { if (recordingPreviewRef.current) setDuration(recordingPreviewRef.current.duration || 0); }}
                    onTimeUpdate={() => { if (recordingPreviewRef.current) setCurrentTime(recordingPreviewRef.current.currentTime || 0); }}
                    className="hidden"
                  />
                  <button
                    onClick={() => {
                      // pause isolated if playing
                      if (isolatedAudioRef.current && !isolatedAudioRef.current.paused) {
                        isolatedAudioRef.current.pause();
                        setIsolatedIsPlaying(false);
                      }
                      playRecordingPreview();
                    }}
                    className="flex items-center justify-center w-8 h-8 rounded-full bg-green-500 hover:bg-green-600 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                    aria-label="Play recording"
                  >
                    <PlayIcon className="h-4 w-4" />
                  </button>
                  <div className="flex-1">
                    <ProgressBar value={currentTime} max={duration} onSeek={(t) => { if (recordingPreviewRef.current) recordingPreviewRef.current.currentTime = t; setCurrentTime(t); }} />
                    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Isolated Audio Preview */}
          {isolatedAudioUrl && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border rounded-lg p-4 bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800"
            >
              <h3 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-3">
                Isolated Audio Preview
              </h3>
              <div className="space-y-2 w-full">
                <div className="flex items-center space-x-3">
                  <audio 
                    ref={isolatedAudioRef} 
                    src={isolatedAudioUrl} 
                    onEnded={handleAudioEnded}
                    onLoadedMetadata={() => { if (isolatedAudioRef.current) setDuration(isolatedAudioRef.current.duration || 0); }}
                    onTimeUpdate={() => { if (isolatedAudioRef.current) setCurrentTime(isolatedAudioRef.current.currentTime || 0); }}
                    className="hidden"
                  />
                  <button
                    onClick={togglePlayback}
                    className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    aria-label={isolatedIsPlaying ? "Pause" : "Play"}
                  >
                    {isolatedIsPlaying ? (
                      <PauseIcon className="h-5 w-5" />
                    ) : (
                      <PlayIcon className="h-5 w-5" />
                    )}
                  </button>
                  <div className="flex-1">
                    <ProgressBar value={currentTime} max={duration} onSeek={(t) => { if (isolatedAudioRef.current) isolatedAudioRef.current.currentTime = t; setCurrentTime(t); }} />
                    <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(duration)}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={playbackRate}
                      onChange={(e) => {
                        const r = Number(e.target.value);
                        setPlaybackRate(r);
                        if (isolatedAudioRef.current) isolatedAudioRef.current.playbackRate = r;
                        if (fileAudioRef.current) fileAudioRef.current.playbackRate = r;
                      }}
                      className="text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1"
                      aria-label="Playback speed"
                    >
                      <option value={0.5}>0.5x</option>
                      <option value={0.75}>0.75x</option>
                      <option value={1}>1x</option>
                      <option value={1.25}>1.25x</option>
                      <option value={1.5}>1.5x</option>
                      <option value={2}>2x</option>
                    </select>
                    <button
                      onClick={handleDownload}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors"
                    >
                      Download
                    </button>
                    <button
                      onClick={() => {
                        // Fully reset to fresh input/record state
                        try {
                          if (isolatedAudioRef.current) {
                            isolatedAudioRef.current.pause();
                            isolatedAudioRef.current.removeAttribute('src');
                          }
                          if (isolatedAudioUrl) {
                            URL.revokeObjectURL(isolatedAudioUrl);
                          }
                        } catch (e) {
                          // ignore
                        }
                        setIsolatedAudioUrl(null);
                        setCurrentTime(0);
                        setDuration(0);
                        setAudioFile(null);
                        setRecordingPreviewUrl(null);
                        setCustomFilename('');
                        // clear file input element so user can re-select same file if desired
                        if (fileInputRef.current) fileInputRef.current.value = '';
                        // ensure recorder UI is closed so user can choose to record anew
                        setShowRecorder(false);
                        setFileIsPlaying(false);
                        setIsolatedIsPlaying(false);
                      }}
                      className="ml-2 px-3 py-1 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded transition-colors"
                    >
                      Change Input
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Recording Component */}
          {showRecorder && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="border rounded-lg p-4 bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800"
            >
              <AudioRecorder 
                onRecordingComplete={handleRecordingComplete}
                onCancel={handleRecordingCancel}
                onError={handleRecordingError}
              />
            </motion.div>
          )}

          {/* Upload Section */}
          <div className="text-center py-8">
            <ArrowsRightLeftIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              Isolate Voice from Background Noise
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Upload an audio or video file to extract clear speech from background noise, music, and ambient sounds.
            </p>
            
            <div className="flex flex-col sm:flex-row justify-center gap-4 mb-6">
              {/* File Upload Button */}
              <motion.button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={isolating || showRecorder}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold disabled:opacity-50 transition-all shadow-lg hover:shadow-xl"
                aria-label="Upload audio/video file"
              >
                {isolating ? 'Isolating Voice...' : audioFile ? 'Change File' : 'Upload Audio/Video File'}
              </motion.button>
              
              {/* Record Audio Button */}
              <motion.button
                type="button"
                onClick={() => setShowRecorder(true)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                disabled={isolating || showRecorder}
                className="px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold disabled:opacity-50 transition-all shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
                aria-label="Record audio"
              >
                <MicrophoneIcon className="h-5 w-5" />
                <span>Record Audio</span>
              </motion.button>
              
              {/* Isolate Button - Only show when audio is selected */}
              {audioFile && !isolatedAudioUrl && (
                <motion.button
                  type="button"
                  onClick={handleIsolateVoice}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  disabled={isolating}
                  className="px-8 py-4 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-lg font-semibold disabled:opacity-50 transition-all shadow-lg hover:shadow-xl"
                  aria-label="Isolate voice"
                >
                  {isolating ? 'Isolating Voice...' : 'Isolate Voice'}
                </motion.button>
              )}
            </div>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".aac,.aiff,.ogg,.mp3,.opus,.wav,.flac,.m4a,.mp4,.avi,.mkv,.mov,.wmv,.flv,.webm,.mpeg,.3gpp"
              onChange={handleFileUpload}
              className="hidden"
              aria-label="Audio/video file upload"
            />
            
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-start space-x-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div>
                  <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">Supported File Types</h4>
                  <ul className="text-sm text-blue-700 dark:text-blue-300 list-disc pl-5 space-y-1">
                    <li><strong>Audio:</strong> AAC, AIFF, OGG, MP3, OPUS, WAV, FLAC, M4A</li>
                    <li><strong>Video:</strong> MP4, AVI, MKV, MOV, WMV, FLV, WEBM, MPEG, 3GPP</li>
                    <li>Maximum file size: 500MB</li>
                    <li>Maximum duration: 1 hour</li>
                  </ul>
                  <div className="mt-3 text-xs text-blue-600 dark:text-blue-400">
                    <p><strong>Tip:</strong> For best results, use clear audio recorded in a noisy environment.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};