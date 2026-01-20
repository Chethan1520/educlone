import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MicrophoneIcon, 
  StopIcon, 
  PauseIcon, 
  PlayIcon, 
  TrashIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob) => void;
  onCancel: () => void;
  onError?: (error: string) => void; // Add optional error callback
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({ onRecordingComplete, onCancel, onError }) => {
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused' | 'recorded'>('idle');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [recordingTime, setRecordingTime] = useState<number>(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      // Clean up any ongoing recording
      if (mediaRecorderRef.current && 
          (mediaRecorderRef.current.state === 'recording' || mediaRecorderRef.current.state === 'paused')) {
        mediaRecorderRef.current.stop();
      }
      
      // Stop all tracks
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      // Revoke object URL
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, []);

  // Start recording
  const startRecording = async (): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setAudioBlob(audioBlob);
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        setRecordingState('recorded');
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setRecordingState('recording');
      
      // Start timer
      startTimer();
    } catch (error) {
      console.error('Error accessing microphone:', error);
      // Use the onError callback if provided, otherwise log the error
      if (onError) {
        onError('Could not access microphone. Please check permissions and try again.');
      }
    }
  };
  
  // Start timer for recording duration
  const startTimer = (): void => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    setRecordingTime(0);
    timerRef.current = setInterval(() => {
      setRecordingTime((prev: number) => prev + 1);
    }, 1000);
  };
  
  // Stop timer
  const stopTimer = (): void => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };
  
  // Pause recording
  const pauseRecording = (): void => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setRecordingState('paused');
      stopTimer();
    }
  };
  
  // Resume recording
  const resumeRecording = (): void => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordingState('recording');
      startTimer();
    }
  };
  
  // Stop recording
  const stopRecording = (): void => {
    if (mediaRecorderRef.current && 
        (mediaRecorderRef.current.state === 'recording' || mediaRecorderRef.current.state === 'paused')) {
      mediaRecorderRef.current.stop();
      stopTimer();
    }
    
    // Stop all tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };
  
  // Play recorded audio
  const playAudio = (): void => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play().catch((error) => {
        console.error('Error playing audio:', error);
      });
    }
  };
  
  // Delete recording and start over
  const deleteRecording = (): void => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioUrl(null);
    setAudioBlob(null);
    setRecordingState('idle');
    setRecordingTime(0);
  };
  
  // Confirm and send recording
  const confirmRecording = (): void => {
    if (audioBlob) {
      onRecordingComplete(audioBlob);
    }
  };
  
  // Cancel recording
  const cancelRecording = (): void => {
    // Clean up
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    stopTimer();
    onCancel();
  };
  
  // Format time for display (MM:SS)
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6 glass rounded-xl p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-semibold text-neutral-900 dark:text-white">Record Your Voice</h3>
        <div className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
          {recordingState !== 'idle' && formatTime(recordingTime)}
        </div>
      </div>
      
      <div className="flex flex-col items-center space-y-6">
        {/* Recording indicator */}
        <div className="relative">
          <motion.div 
            className={`w-24 h-24 rounded-full flex items-center justify-center ${
              recordingState === 'recording' 
                ? 'bg-danger-100 dark:bg-danger-900/30' 
                : recordingState === 'paused' 
                  ? 'bg-warning-100 dark:bg-warning-900/30' 
                  : 'bg-neutral-100 dark:bg-neutral-700'
            } shadow-lg backdrop-blur-sm`}
            animate={recordingState === 'recording' ? { scale: [1, 1.1, 1] } : {}}
            transition={{ duration: 1, repeat: Infinity }}
          >
            <MicrophoneIcon className={`h-12 w-12 ${
              recordingState === 'recording' 
                ? 'text-danger-600 dark:text-danger-400' 
                : recordingState === 'paused' 
                  ? 'text-warning-600 dark:text-warning-400' 
                  : 'text-neutral-600 dark:text-neutral-400'
            }`} />
          </motion.div>
          
          {recordingState === 'recording' && (
            <motion.div 
              className="absolute -top-2 -right-2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              <div className="w-6 h-6 bg-danger-500 rounded-full animate-ping"></div>
            </motion.div>
          )}
        </div>
        
        {/* Recording controls */}
        <AnimatePresence mode="wait">
          {recordingState === 'idle' && (
            <motion.button
              key="start"
              type="button"
              onClick={startRecording}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center space-x-2 px-6 py-3.5 bg-gradient-to-r from-danger-600 to-danger-700 hover:from-danger-700 hover:to-danger-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all group"
              aria-label="Start recording"
            >
              <MicrophoneIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
              <span>Start Recording</span>
            </motion.button>
          )}
          
          {recordingState === 'recording' && (
            <motion.div
              key="recording"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex space-x-4"
            >
              <motion.button
                type="button"
                onClick={pauseRecording}
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 px-6 py-3.5 bg-gradient-to-r from-warning-600 to-warning-700 hover:from-warning-700 hover:to-warning-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all group"
                aria-label="Pause recording"
              >
                <PauseIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span>Pause</span>
              </motion.button>
              
              <motion.button
                type="button"
                onClick={stopRecording}
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 px-6 py-3.5 bg-gradient-to-r from-danger-600 to-danger-700 hover:from-danger-700 hover:to-danger-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all group"
                aria-label="Stop recording"
              >
                <StopIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span>Stop</span>
              </motion.button>
            </motion.div>
          )}
          
          {recordingState === 'paused' && (
            <motion.div
              key="paused"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex space-x-4"
            >
              <motion.button
                type="button"
                onClick={resumeRecording}
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 px-6 py-3.5 bg-gradient-to-r from-success-600 to-success-700 hover:from-success-700 hover:to-success-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all group"
                aria-label="Resume recording"
              >
                <MicrophoneIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span>Resume</span>
              </motion.button>
              
              <motion.button
                type="button"
                onClick={stopRecording}
                whileHover={{ scale: 1.05, y: -3 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center space-x-2 px-6 py-3.5 bg-gradient-to-r from-danger-600 to-danger-700 hover:from-danger-700 hover:to-danger-800 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all group"
                aria-label="Stop recording"
              >
                <StopIcon className="h-5 w-5 group-hover:scale-110 transition-transform" />
                <span>Stop</span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Audio playback controls */}
        <AnimatePresence>
          {recordingState === 'recorded' && audioUrl && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full space-y-4"
            >
              <div className="p-4 bg-gradient-to-br from-primary-50 to-accent-50 dark:from-neutral-800 dark:to-neutral-800/80 rounded-xl border border-primary-200 dark:border-neutral-700 backdrop-blur-sm">
                <audio 
                  src={audioUrl} 
                  className="w-full"
                  controls
                  aria-label="Recorded audio playback"
                />
              </div>
              
              <div className="flex flex-wrap justify-center gap-3">
                <motion.button
                  type="button"
                  onClick={playAudio}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all group"
                  aria-label="Play recorded audio"
                >
                  <PlayIcon className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>Play</span>
                </motion.button>
                
                <motion.button
                  type="button"
                  onClick={deleteRecording}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-neutral-600 to-neutral-700 hover:from-neutral-700 hover:to-neutral-800 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all group"
                  aria-label="Delete recording"
                >
                  <TrashIcon className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>Delete</span>
                </motion.button>
                
                <motion.button
                  type="button"
                  onClick={confirmRecording}
                  whileHover={{ scale: 1.05, y: -3 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all group"
                  aria-label="Use this recording"
                >
                  <MicrophoneIcon className="h-4 w-4 group-hover:scale-110 transition-transform" />
                  <span>Use Recording</span>
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Cancel button */}
        <motion.button
          type="button"
          onClick={cancelRecording}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex items-center space-x-2 px-4 py-2.5 text-neutral-600 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 rounded-lg font-medium transition-all group"
          aria-label="Cancel recording and return to upload"
        >
          <ArrowPathIcon className="h-4 w-4 group-hover:rotate-180 transition-transform" />
          <span>Back to Upload</span>
        </motion.button>
      </div>
      
      {/* Recording tips */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800 backdrop-blur-sm"
      >
        <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2 flex items-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Recording Tips
        </h4>
        <ul className="text-sm text-blue-700 dark:text-blue-300 list-disc pl-5 space-y-1">
          <li>Find a quiet environment with minimal background noise</li>
          <li>Speak clearly at a consistent volume</li>
          <li>Aim for 1-2 minutes of continuous speech</li>
          <li>You can pause and resume recording as needed</li>
        </ul>
      </motion.div>
    </div>
  );
};