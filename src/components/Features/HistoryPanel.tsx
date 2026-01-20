import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ClockIcon,
  PlayIcon,
  DocumentDuplicateIcon,
  TrashIcon,
  CheckCircleIcon,
  MagnifyingGlassIcon,
  ArrowsUpDownIcon
} from '@heroicons/react/24/outline';
import { HistoryItem } from '../../types';
import { historyAPI } from '../../services/api';
import { HistorySkeleton } from '../Common/LoadingSpinner';
import { EmptyState } from '../Common/EmptyState';

export const HistoryPanel: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'date' | 'type' | 'length'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [copiedIds, setCopiedIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadHistory();
    const onAudioUpdated = () => loadHistory();
    window.addEventListener('audio-updated', onAudioUpdated as EventListener);
    return () => { window.removeEventListener('audio-updated', onAudioUpdated as EventListener); };
  }, []);

  const loadHistory = async () => {
    try {
      const data = await historyAPI.getUserHistory();
      console.log('Loaded history data:', data);
      setHistory(data);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // Mark as copied temporarily
      setCopiedIds(prev => new Set(prev).add(id));
      // Reset copied state after 2 seconds
      setTimeout(() => {
        setCopiedIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(id);
          return newSet;
        });
      }, 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
      alert('Failed to copy text to clipboard');
    }
  };

  // Filter and sort history items
  const processedHistory = (() => {
    let filtered = history;

    // Apply type filter
    if (filter !== 'all') {
      filtered = filtered.filter(item => item.type === filter);
    }

    // Apply search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        (item.text && item.text.toLowerCase().includes(query)) ||
        (item.sourceText && item.sourceText.toLowerCase().includes(query)) ||
        (item.transcript && item.transcript.toLowerCase().includes(query)) ||
        (item.response && item.response.toLowerCase().includes(query))
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'date':
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
          break;
        case 'type':
          comparison = a.type.localeCompare(b.type);
          break;
        case 'length':
          const aLength = (a.text || a.sourceText || a.transcript || a.response || '').length;
          const bLength = (b.text || b.sourceText || b.transcript || b.response || '').length;
          comparison = aLength - bLength;
          break;
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });

    return filtered;
  })();

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this history item?')) return;
    setDeletingIds(prev => new Set(prev).add(id));
    try {
      const result = await historyAPI.deleteHistoryItem(id);
      if (result.success) {
        alert('History item deleted successfully!');
        await loadHistory(); // Reload history from backend for UI sync
      } else {
        alert(result.message || 'Failed to delete history item.');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
      alert(`Failed to delete history item: ${errorMessage}`);
    } finally {
      setDeletingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const handleSelectAll = () => {
    if (selectedIds.size === processedHistory.length) {
      // If all are selected, deselect all
      setSelectedIds(new Set());
    } else {
      // Select all currently filtered items
      const allIds = new Set(processedHistory.map(item => item._id || '').filter(id => id));
      setSelectedIds(allIds);
    }
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;

    if (!window.confirm(`Are you sure you want to delete ${selectedIds.size} selected history item(s)?`)) return;

    setIsDeletingAll(true);
    try {
      // Delete all selected items
      const deletePromises = Array.from(selectedIds).map(id =>
        historyAPI.deleteHistoryItem(id)
      );

      const results = await Promise.all(deletePromises);
      const successfulDeletes = results.filter(result => result.success).length;

      if (successfulDeletes > 0) {
        alert(`${successfulDeletes} history item(s) deleted successfully!`);
        setSelectedIds(new Set()); // Clear selection
        await loadHistory(); // Reload history from backend for UI sync
      } else {
        alert('Failed to delete selected history items.');
      }
    } catch (error: any) {
      console.error('Failed to delete selected items:', error);
      alert('Failed to delete selected history items.');
    } finally {
      setIsDeletingAll(false);
    }
  };

  const handleItemSelect = (id: string) => {
    setSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleItemExpansion = (id: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const getTypeLabel = (type: string) => {
    const labels = {
      'tts': 'Text-to-Speech',
      'stt': 'Speech-to-Text',
      'translation': 'Translation',
      'voice-cloning': 'Voice Cloning',
      'ask-ai': 'Ask AI'
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getTypeColor = (type: string) => {
    const colors = {
      'tts': 'bg-blue-100/50 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50',
      'stt': 'bg-purple-100/50 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300 border border-purple-200/50 dark:border-purple-800/50',
      'translation': 'bg-indigo-100/50 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-800/50',
      'voice-cloning': 'bg-emerald-100/50 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/50',
      'ask-ai': 'bg-amber-100/50 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border border-amber-200/50 dark:border-amber-800/50'
    };
    return colors[type as keyof typeof colors] || 'bg-slate-100/50 text-slate-800 border border-slate-200/50';
  };

  const getItemText = (item: HistoryItem) => {
    // For translation items, we might want to show both source and target text
    if (item.type === 'translation') {
      return `${item.sourceText || ''}\n${item.response || ''}`.trim();
    }
    return item.text || item.sourceText || item.transcript || item.response || '';
  };

  const getCharacterCount = (item: HistoryItem) => {
    return (item.text || item.sourceText || item.transcript || item.response || '').length;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="h-8 w-8 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
          <div className="h-8 w-48 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-10 bg-slate-200 dark:bg-slate-700 rounded-lg animate-pulse" />
            ))}
          </div>
          <HistorySkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <ClockIcon className="h-8 w-8 text-blue-600" />
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">History</h2>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 glass"
      >
        {/* Advanced Filters */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filter by Type
            </label>
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                // Clear selection when filter changes
                setSelectedIds(new Set());
              }}
              className="w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white/50 dark:bg-slate-700/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 backdrop-blur-sm"
            >
              <option value="all">All Types</option>
              <option value="tts">Text-to-Speech</option>
              <option value="stt">Speech-to-Text</option>
              <option value="translation">Translation</option>
              <option value="voice-cloning">Voice Cloning</option>
            </select>
          </div>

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
                placeholder="Search history..."
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white/50 dark:bg-slate-700/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 backdrop-blur-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Sort By
            </label>
            <div className="flex space-x-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'date' | 'type' | 'length')}
                className="flex-1 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white/50 dark:bg-slate-700/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 backdrop-blur-sm"
              >
                <option value="date">Date</option>
                <option value="type">Type</option>
                <option value="length">Length</option>
              </select>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white/50 dark:bg-slate-700/50 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 backdrop-blur-sm"
              >
                <ArrowsUpDownIcon className={`h-5 w-5 ${sortOrder === 'asc' ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSelectAll}
              className="flex items-center space-x-1 px-3 py-2 text-sm rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 transition-colors"
            >
              {selectedIds.size === processedHistory.length ? (
                <>
                  <CheckCircleIcon className="h-4 w-4" />
                  <span>Deselect All</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75l3 3m0 0l3-3m-3 3v-7.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Select All</span>
                </>
              )}
            </button>

            <button
              onClick={handleDeleteSelected}
              disabled={selectedIds.size === 0 || isDeletingAll}
              className={`flex items-center space-x-1 px-3 py-2 text-sm rounded-lg transition-colors ${selectedIds.size === 0 || isDeletingAll
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-600 dark:text-gray-400'
                : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
            >
              {isDeletingAll ? (
                <>
                  <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <TrashIcon className="h-4 w-4" />
                  <span>Delete Selected ({selectedIds.size})</span>
                </>
              )}
            </button>
          </div>

          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {processedHistory.length} of {history.length} items
          </div>
        </div>

        {processedHistory.length === 0 ? (
          <EmptyState
            icon={ClockIcon}
            title="No history found"
            description={
              searchQuery
                ? "No items match your search criteria. Try adjusting your filters."
                : "Start using the platform features like Text-to-Speech or Voice Cloning to build your history."
            }
            actionLabel={searchQuery ? "Clear Search" : "Create New TTS"}
            onAction={() => {
              if (searchQuery) {
                setSearchQuery('');
                setFilter('all');
              } else {
                window.location.hash = '#/tts';
              }
            }}
          />
        ) : (
          <div className="space-y-4">
            {processedHistory.map((item, index) => (
              <motion.div
                key={item._id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`border rounded-xl p-4 hover:shadow-md transition-all relative backdrop-blur-sm ${selectedIds.has(item._id || '')
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-900/20'
                  : 'border-slate-200/50 dark:border-slate-700/50 bg-white/40 dark:bg-slate-800/40'
                  }`}
              >
                {/* Selection indicator */}
                <div
                  className="absolute top-2 left-2 cursor-pointer"
                  onClick={() => item._id && handleItemSelect(item._id)}
                >
                  {selectedIds.has(item._id || '') ? (
                    <div className="h-5 w-5 rounded-full bg-blue-600 flex items-center justify-center">
                      <CheckCircleIcon className="h-4 w-4 text-white" />
                    </div>
                  ) : (
                    <div className="h-5 w-5 rounded-full border-2 border-gray-300 dark:border-gray-600"></div>
                  )}
                </div>

                <div className="flex items-start justify-between pl-8">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeColor(item.type)}`}>
                        {getTypeLabel(item.type)}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(item.date).toLocaleDateString()}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {getCharacterCount(item)} characters
                      </span>
                    </div>
                    <p className="text-gray-700 dark:text-gray-300 text-sm line-clamp-2">
                      {item.text || item.sourceText || item.transcript || item.response || 'No preview available'}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => item._id && toggleItemExpansion(item._id)}
                      className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-200 rounded-lg transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </button>
                    {item.audioUrl && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                      >
                        <PlayIcon className="h-4 w-4" />
                      </motion.button>
                    )}
                    {/* Copy to clipboard button */}
                    {item._id && getItemText(item) && (
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        className={`p-2 rounded-lg transition-colors ${copiedIds.has(item._id)
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-200 hover:bg-gray-300 text-gray-700 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-gray-200'
                          }`}
                        title={copiedIds.has(item._id) ? 'Copied!' : 'Copy to clipboard'}
                        onClick={() => copyToClipboard(getItemText(item), item._id!)}
                      >
                        {copiedIds.has(item._id) ? (
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        ) : (
                          <DocumentDuplicateIcon className="h-4 w-4" />
                        )}
                      </motion.button>
                    )}
                    {/* Download button removed as per user request */}
                    {item._id && (
                      <motion.button
                        whileHover={{ scale: deletingIds.has(item._id) ? 1 : 1.1 }}
                        disabled={deletingIds.has(item._id)}
                        className={`p-2 rounded-lg transition-colors ${deletingIds.has(item._id)
                          ? 'bg-gray-400 cursor-not-allowed text-gray-600'
                          : 'bg-red-600 hover:bg-red-700 text-white'
                          }`}
                        title={deletingIds.has(item._id) ? 'Deleting...' : 'Delete'}
                        onClick={() => handleDelete(item._id!)}
                      >
                        {deletingIds.has(item._id) ? (
                          <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                        ) : (
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        )}
                      </motion.button>
                    )}
                  </div>
                </div>

                {/* Expanded view */}
                {expandedItems.has(item._id || '') && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600"
                  >
                    <div className="bg-slate-50/50 dark:bg-slate-700/30 p-4 rounded-xl border border-slate-200/50 dark:border-slate-600/50 backdrop-blur-sm">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-2">Full Content:</h4>
                      <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
                        {getItemText(item)}
                      </pre>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};