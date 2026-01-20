import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  DocumentDuplicateIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  SpeakerWaveIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { voiceCloningAPI, ClonedVoice } from '../../services/api';
import { ttsAPI } from '../../services/api';
import { CardSkeleton } from '../Common/LoadingSpinner';
import { EmptyState } from '../Common/EmptyState';

export const ClonedVoicesPanel: React.FC = () => {
  const [clonedVoices, setClonedVoices] = useState<ClonedVoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingVoiceId, setEditingVoiceId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [testText, setTestText] = useState('Hello, this is a test of my cloned voice.');
  const [generatingSpeech, setGeneratingSpeech] = useState<{ [key: string]: boolean }>({});
  const [audioUrls, setAudioUrls] = useState<{ [key: string]: string }>({});
  const [deletingVoiceId, setDeletingVoiceId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch cloned voices when component mounts
  useEffect(() => {
    fetchClonedVoices();
  }, []);

  const fetchClonedVoices = async () => {
    try {
      setLoading(true);
      const voices = await voiceCloningAPI.listClonedVoices();
      setClonedVoices(voices);
    } catch (error) {
      console.error('Failed to fetch cloned voices:', error);
      setError('Failed to fetch cloned voices. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const startEditing = (voice: ClonedVoice) => {
    setEditingVoiceId(voice.voiceId);
    setEditName(voice.uiName || voice.originalName);
  };

  const cancelEditing = () => {
    setEditingVoiceId(null);
    setEditName('');
  };

  const saveEdit = async (voiceId: string) => {
    try {
      const updatedVoice = await voiceCloningAPI.renameClonedVoice(voiceId, editName);
      setClonedVoices(prev => prev.map(v =>
        v.voiceId === voiceId ? { ...v, uiName: updatedVoice.uiName } : v
      ));
      setEditingVoiceId(null);
      setEditName('');
    } catch (error) {
      console.error('Failed to rename voice:', error);
      setError('Failed to rename voice. Please try again.');
    }
  };

  const deleteVoice = async (voiceId: string) => {
    setDeletingVoiceId(voiceId);
    try {
      await voiceCloningAPI.deleteClonedVoice(voiceId);
      setClonedVoices(prev => prev.filter(voice => voice.voiceId !== voiceId));
    } catch (error) {
      console.error('Failed to delete voice:', error);
      setError('Failed to delete voice. Please try again.');
    } finally {
      setDeletingVoiceId(null);
    }
  };

  const generateSpeech = async (voiceId: string) => {
    if (!testText.trim()) return;

    setGeneratingSpeech(prev => ({ ...prev, [voiceId]: true }));
    try {
      const audioBlob = await ttsAPI.generateSpeech({
        text: testText,
        language: 'en-US',
        voice: voiceId,
        engine: 'elevenlabs',
        mode: 'tts',
        options: {
          pitch: 0,
          pace: 1,
          loudness: 1.0,
          sample_rate: 24000
        }
      });

      if (audioBlob) {
        const url = URL.createObjectURL(audioBlob);
        setAudioUrls(prev => ({ ...prev, [voiceId]: url }));
      }
    } catch (error) {
      console.error('Error generating speech:', error);
      setError('Failed to generate speech. Please try again.');
    } finally {
      setGeneratingSpeech(prev => ({ ...prev, [voiceId]: false }));
    }
  };

  const getDisplayName = (voice: ClonedVoice) => {
    return voice.uiName || voice.originalName;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3 mb-6">
          <DocumentDuplicateIcon className="h-8 w-8 text-emerald-600" />
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">My Cloned Voices</h2>
        </div>
        <CardSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <DocumentDuplicateIcon className="h-8 w-8 text-emerald-600" />
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">My Cloned Voices</h2>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl backdrop-blur-sm">
          <div className="flex items-center space-x-2">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />
            <span className="text-red-700 dark:text-red-300 font-medium">Error</span>
          </div>
          <p className="mt-2 text-red-700 dark:text-red-300 text-sm">{error}</p>
          <button
            onClick={() => setError(null)}
            className="mt-2 text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {clonedVoices.length === 0 ? (
        <EmptyState
          icon={DocumentDuplicateIcon}
          title="No Cloned Voices Yet"
          description="Create your first voice clone in the Voice Cloning panel to get started."
          actionLabel="Create Voice Clone"
          onAction={() => window.location.hash = '#/voice-cloning'}
        />
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
        >
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Test Text for Voice Generation
            </label>
            <textarea
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="Enter text to test your cloned voices..."
              rows={3}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {clonedVoices.map((voice) => (
              <motion.div
                key={voice.voiceId}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="border border-gray-200 dark:border-gray-700 rounded-md p-3 bg-gray-50 dark:bg-gray-700/30 text-sm"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    {editingVoiceId === voice.voiceId ? (
                      <div className="flex items-center space-x-1">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 px-1.5 py-0.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          autoFocus
                        />
                        <button
                          onClick={() => saveEdit(voice.voiceId)}
                          className="p-0.5 text-green-600 hover:text-green-800"
                        >
                          <CheckIcon className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={cancelEditing}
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
                          <button
                            onClick={() => startEditing(voice)}
                            className="p-0.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                          >
                            <PencilIcon className="h-3.5 w-3.5" />
                          </button>
                          {/* Delete button - only for cloned voices */}
                          <button
                            onClick={() => deleteVoice(voice.voiceId)}
                            disabled={deletingVoiceId === voice.voiceId}
                            className="p-0.5 text-red-500 hover:text-red-700 dark:hover:text-red-300 disabled:opacity-50"
                            title="Delete voice"
                          >
                            {deletingVoiceId === voice.voiceId ? (
                              <div className="animate-spin rounded-full h-3.5 w-3.5 border-t-2 border-b-2 border-red-500"></div>
                            ) : (
                              <XMarkIcon className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                      ID: {voice.voiceId.substring(0, 6)}...
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mt-2">
                  <button
                    onClick={() => generateSpeech(voice.voiceId)}
                    disabled={generatingSpeech[voice.voiceId] || !testText.trim()}
                    className="flex items-center space-x-1 px-2 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded disabled:opacity-50 transition-colors"
                  >
                    {generatingSpeech[voice.voiceId] ? (
                      <>
                        <div className="animate-spin rounded-full h-2.5 w-2.5 border-t-2 border-b-2 border-white"></div>
                        <span>Gen...</span>
                      </>
                    ) : (
                      <>
                        <SpeakerWaveIcon className="h-2.5 w-2.5" />
                        <span>Test</span>
                      </>
                    )}
                  </button>
                </div>

                {audioUrls[voice.voiceId] && (
                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                    <audio
                      controls
                      src={audioUrls[voice.voiceId]}
                      className="w-full h-8"
                    >
                      Your browser does not support the audio element.
                    </audio>
                  </div>
                )}

                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p className="truncate">Created: {new Date(voice.createdAt).toLocaleDateString()}</p>
                  <p className="truncate">Original: {voice.originalName}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};