import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SunIcon, MoonIcon, UserCircleIcon, ArrowPathIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import { useGlobalError } from '../../contexts/GlobalErrorContext';
import { ProfileModal } from '../Common/ProfileModal';

// Map tab IDs to display names
const tabNames: Record<string, string> = {
  'tts': 'Text-to-Speech',
  'stt': 'Speech-to-Text',
  'voice-cloning': 'Voice Cloning',
  'voice-cloning-tts': 'Cloned Voice TTS',
  'cloned-voices': 'My Cloned Voices',
  'translation': 'Translation',
  'voice-isolator': 'Voice Isolator',
  'audio-files': 'Audio Files',
  'history': 'History'
};

export const Header: React.FC = () => {
  const { mode, toggle } = useTheme();
  const { user } = useAuth();
  const { hasError, refresh } = useGlobalError();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  // Get current tab from URL or default to 'tts'
  const getCurrentTab = () => {
    const path = window.location.hash.replace('#/', '');
    return tabNames[path] || 'Text-to-Speech';
  };

  return (
    <>
      <ProfileModal isOpen={isProfileModalOpen} onClose={() => setIsProfileModalOpen(false)} />
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel border-x-0 border-t-0 sticky top-0 z-40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between py-4 gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <motion.span
                  className="text-2xl font-extrabold text-gradient tracking-tight select-none"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Educlone: Al-Powered Voice Replication For Education
                </motion.span>
              </div>

              {/* Mobile breadcrumbs */}
              <div className="md:hidden">
                <div className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                  {getCurrentTab()}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end space-x-4">
              {/* Desktop breadcrumbs removed - header no longer shows static breadcrumb */}

              {/* Desktop breadcrumbs removed - header no longer shows static breadcrumb */}

              <div className="flex items-center space-x-3">
                {/* Reload Button */}
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 180 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={refresh}
                  className={`p-2.5 rounded-xl border shadow-sm hover:shadow-md backdrop-blur-sm transition-all relative ${hasError
                      ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400'
                      : 'bg-slate-100/50 dark:bg-slate-800/50 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 border-slate-200/50 dark:border-slate-700/50 text-slate-600 dark:text-slate-300'
                    }`}
                  aria-label="Reload and refresh"
                >
                  <ArrowPathIcon className="h-5 w-5" />
                  {hasError && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                    </span>
                  )}
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1, rotate: 15 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={toggle}
                  aria-label="Toggle theme"
                  className="p-2.5 rounded-xl bg-slate-100/50 dark:bg-slate-800/50 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 border border-slate-200/50 dark:border-slate-700/50 text-slate-600 dark:text-slate-300 shadow-sm hover:shadow-md backdrop-blur-sm transition-all"
                >
                  {mode === 'light' ? (
                    <MoonIcon className="h-5 w-5" />
                  ) : (
                    <SunIcon className="h-5 w-5 text-amber-400" />
                  )}
                </motion.button>

                {user && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    whileHover={{ scale: 1.02 }}
                    className="relative flex items-center space-x-3 px-4 py-2.5 rounded-xl glass-panel border-0 bg-white/50 dark:bg-slate-800/50 hover:bg-white/80 dark:hover:bg-slate-800/80 transition-all"
                  >
                    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-500 text-white font-bold text-lg shadow-md">
                      {user.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="hidden md:flex flex-col pr-2">
                      <span className="text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-tight">
                        {user.name}
                      </span>
                      <span className="text-xs text-neutral-500 dark:text-neutral-400 leading-tight">
                        {user.email}
                      </span>
                    </div>
                    {/* Profile icon that opens modal */}
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setIsProfileModalOpen(true)}
                      className="ml-2 p-1.5 rounded-full hover:bg-neutral-200 dark:hover:bg-neutral-800 transition"
                      aria-label="Profile"
                    >
                      <UserCircleIcon className="h-6 w-6 text-neutral-500 dark:text-neutral-400" />
                    </motion.button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.header>
    </>
  );
};