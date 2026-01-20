import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MusicalNoteIcon, 
  PlayIcon, 
  ArrowDownTrayIcon, 
  TrashIcon,
  PencilIcon,
  CheckIcon,
  XMarkIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { audioAPI, AudioMetadata } from '../../services/api';

export const AudioFileManager: React.FC = () => {
  const [audioFiles, setAudioFiles] = useState<AudioMetadata[]>([]);
  const [filteredAudioFiles, setFilteredAudioFiles] = useState<AudioMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [playingAudio, setPlayingAudio] = useState<string | null>(null);
  const [audioUrls, setAudioUrls] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('date');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // Fetch audio files when component mounts
  useEffect(() => {
    fetchAudioFiles();
    const onAudioUpdated = () => fetchAudioFiles();
    window.addEventListener('audio-updated', onAudioUpdated as EventListener);
    return () => { window.removeEventListener('audio-updated', onAudioUpdated as EventListener); };
  }, []);

  // Filter and sort audio files
  useEffect(() => {
    let filtered = [...audioFiles];
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(file => 
        (file.uiName && file.uiName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (file.text && file.text.toLowerCase().includes(searchQuery.toLowerCase())) ||
        file.language.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply type filter
    if (filterType !== 'all') {
      if (filterType === 'cloned') {
        filtered = filtered.filter(file => file.voiceId !== null);
      } else if (filterType === 'tts') {
        filtered = filtered.filter(file => file.voiceId === null && file.language !== 'isolated');
      } else if (filterType === 'isolated') {
        filtered = filtered.filter(file => file.language === 'isolated');
      }
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      if (sortBy === 'name') {
        const nameA = (a.uiName || getDisplayName(a)).toLowerCase();
        const nameB = (b.uiName || getDisplayName(b)).toLowerCase();
        return nameA.localeCompare(nameB);
      } else {
        // Sort by date (newest first)
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
    
    setFilteredAudioFiles(filtered);
  }, [audioFiles, searchQuery, filterType, sortBy]);

  const fetchAudioFiles = async () => {
    try {
      setLoading(true);
      const files = await audioAPI.getUserAudioFiles();
      setAudioFiles(files);
    } catch (error) {
      console.error('Failed to fetch audio files:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = async (fileId: string) => {
    try {
      // If we're already playing this file, pause it
      if (playingAudio === fileId) {
        setPlayingAudio(null);
        return;
      }

      // If we have a URL for this file, just play it
      if (audioUrls[fileId]) {
        setPlayingAudio(fileId);
        return;
      }

      // Otherwise, fetch the audio stream
      const audioBlob = await audioAPI.streamAudioFile(fileId);
      const url = URL.createObjectURL(audioBlob);
      
      setAudioUrls(prev => ({ ...prev, [fileId]: url }));
      setPlayingAudio(fileId);
    } catch (error) {
      console.error('Failed to play audio file:', error);
    }
  };

  const handleDownload = async (fileId: string, fileName: string) => {
    try {
      const audioBlob = await audioAPI.downloadAudioFile(fileId);
      const url = URL.createObjectURL(audioBlob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || `audio-${fileId}.mp3`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      // Clean up the URL object
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download audio file:', error);
    }
  };

  const handleDelete = async (fileId: string) => {
    try {
      await audioAPI.deleteAudioFile(fileId);
      // Remove the file from the list
      setAudioFiles(prev => prev.filter(file => file._id !== fileId));
      
      // If we were playing this file, stop it
      if (playingAudio === fileId) {
        setPlayingAudio(null);
      }
      
      // Clean up the audio URL if it exists
      if (audioUrls[fileId]) {
        URL.revokeObjectURL(audioUrls[fileId]);
        setAudioUrls(prev => {
          const newUrls = { ...prev };
          delete newUrls[fileId];
          return newUrls;
        });
      }
    } catch (error) {
      console.error('Failed to delete audio file:', error);
    }
  };

  const startEditing = (file: AudioMetadata) => {
    setEditingId(file._id);
    setEditName(file.uiName || getDisplayName(file));
  };

  const saveEdit = () => {
    // In a real implementation, you would call an API to update the file name
    // For now, we'll just update the local state
    setAudioFiles(prev => prev.map(file => 
      file._id === editingId ? {...file, uiName: editName} : file
    ));
    setEditingId(null);
    setEditName('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName('');
  };

  const getDisplayName = (file: AudioMetadata) => {
    if (file.uiName) {
      return file.uiName;
    }
    
    if (file.voiceId) {
      return `Cloned Voice (${file.voiceId.substring(0, 8)})`;
    }
    
    return 'TTS Audio';
  };

  const getFileType = (file: AudioMetadata) => {
    if (file.language === 'isolated') return 'Voice Isolator';
    return file.voiceId ? 'Cloned Voice' : 'TTS';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <MusicalNoteIcon className="h-8 w-8 text-emerald-600" />
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Audio File Manager</h2>
      </div>

      {/* Filters */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Search
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search files..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by Type
            </label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Types</option>
              <option value="cloned">Cloned Voice</option>
              <option value="tts">TTS</option>
              <option value="isolated">Voice Isolator</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Sort By
            </label>
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              <option value="date">Date Created</option>
              <option value="name">Name</option>
            </select>
          </div>
        </div>
      </motion.div>

      {filteredAudioFiles.length === 0 ? (
        <div className="text-center py-12">
          <MusicalNoteIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            No Audio Files Found
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Generate some TTS or cloned voice audio to see them here.
          </p>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-lg"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredAudioFiles.map((file) => (
              <motion.div
                key={file._id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="border border-gray-200 dark:border-gray-700 rounded-md p-3 bg-gray-50 dark:bg-gray-700/30 text-sm"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    {editingId === file._id ? (
                      <div className="flex items-center space-x-1 mb-1.5">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 px-1.5 py-0.5 text-xs rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                          autoFocus
                        />
                        <button
                          onClick={saveEdit}
                          className="p-0.5 text-green-600 hover:text-green-800"
                        >
                          <CheckIcon className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-0.5 text-red-600 hover:text-red-800"
                        >
                          <XMarkIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between mb-1.5">
                        <h3 className="font-medium text-gray-900 dark:text-white truncate text-sm">
                          {getDisplayName(file)}
                        </h3>
                        <button
                          onClick={() => startEditing(file)}
                          className="p-0.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          <PencilIcon className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center space-x-1 text-xs text-gray-500 dark:text-gray-400">
                      <span>{getFileType(file) === 'Cloned Voice' ? 'C' : getFileType(file) === 'Voice Isolator' ? 'I' : 'T'}</span>
                      <span>•</span>
                      <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span>{file.language}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mt-2">
                  <button
                    onClick={() => handlePlay(file._id)}
                    className="flex items-center space-x-1 px-2 py-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded disabled:opacity-50 transition-colors"
                  >
                    <PlayIcon className="h-2.5 w-2.5" />
                    <span className="text-xs">{playingAudio === file._id ? 'Pause' : 'Play'}</span>
                  </button>
                  
                  <button
                    onClick={() => handleDownload(file._id, `${getDisplayName(file)}.mp3`)}
                    className="flex items-center space-x-1 px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                  >
                    <ArrowDownTrayIcon className="h-2.5 w-2.5" />
                    <span className="text-xs">DL</span>
                  </button>
                  
                  <button
                    onClick={() => handleDelete(file._id)}
                    className="flex items-center space-x-1 px-2 py-1 text-xs bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                  >
                    <TrashIcon className="h-2.5 w-2.5" />
                    <span className="text-xs">Del</span>
                  </button>
                </div>

                {playingAudio === file._id && audioUrls[file._id] && (
                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                    <audio 
                      controls 
                      src={audioUrls[file._id]} 
                      autoPlay
                      onEnded={() => setPlayingAudio(null)}
                      className="w-full h-8"
                    >
                      Your browser does not support the audio element.
                    </audio>
                  </div>
                )}

                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                  <p className="truncate">Text: {file.text.substring(0, 30)}...</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};