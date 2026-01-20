import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserIcon, CalendarIcon, EnvelopeIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../../contexts/AuthContext';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div className="glass-panel w-full max-w-md rounded-3xl shadow-2xl shadow-black/20 overflow-hidden relative">
              <div className="p-6">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h3>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <XMarkIcon className="h-6 w-6 text-slate-500 dark:text-slate-400" />
                  </motion.button>
                </div>

                <div className="flex items-center space-x-6 mb-8">
                  <motion.div
                    className="w-20 h-20 bg-gradient-to-br from-primary-500 to-accent-500 rounded-2xl flex items-center justify-center shadow-lg shadow-primary-500/20"
                    whileHover={{ scale: 1.05, rotate: 5 }}
                  >
                    <UserIcon className="h-10 w-10 text-white" />
                  </motion.div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{user.name}</h3>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">EduClone User</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 mb-8">
                  <div className="bg-gradient-to-br from-primary-500/5 to-primary-600/5 p-4 rounded-2xl border border-primary-500/10 backdrop-blur-sm">
                    <div className="flex items-center space-x-3">
                      <EnvelopeIcon className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                      <div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Email</p>
                        <p className="text-lg font-medium text-slate-900 dark:text-white">{user.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-accent-500/5 to-accent-600/5 p-4 rounded-2xl border border-accent-500/10 backdrop-blur-sm">
                    <div className="flex items-center space-x-3">
                      <CalendarIcon className="h-6 w-6 text-accent-600 dark:text-accent-400" />
                      <div>
                        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Member Since</p>
                        <p className="text-lg font-medium text-slate-900 dark:text-white">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50/50 dark:bg-slate-900/50 p-5 rounded-2xl mb-8 border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 uppercase tracking-wider">Statistics</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center bg-white dark:bg-slate-800 p-3 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                      <p className="text-2xl font-bold text-primary-600 dark:text-primary-400">{user.history.filter(h => h.type === 'tts').length}</p>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">TTS Generated</p>
                    </div>
                    <div className="text-center bg-white dark:bg-slate-800 p-3 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                      <p className="text-2xl font-bold text-secondary-600 dark:text-secondary-400">{user.history.filter(h => h.type === 'stt').length}</p>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Transcribed</p>
                    </div>
                    <div className="text-center bg-white dark:bg-slate-800 p-3 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                      <p className="text-2xl font-bold text-accent-600 dark:text-accent-400">{user.history.filter(h => h.type === 'translation').length}</p>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Translations</p>
                    </div>
                    <div className="text-center bg-white dark:bg-slate-800 p-3 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
                      <p className="text-2xl font-bold text-success-600 dark:text-success-400">{user.history.filter(h => h.type === 'voice-cloning').length}</p>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Cloned Voices</p>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <motion.button
                    onClick={logout}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-3.5 bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-rose-500/20"
                  >
                    Sign Out
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};