import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import {
  MicrophoneIcon,
  SpeakerWaveIcon,
  DocumentDuplicateIcon,
  LanguageIcon,
  ClockIcon,
  MusicalNoteIcon,
  FolderIcon,
  ArrowsRightLeftIcon
} from '@heroicons/react/24/outline';

interface NavigationProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

const tabs = [
  { id: 'tts', label: 'Text-to-Speech', icon: SpeakerWaveIcon },
  { id: 'stt', label: 'Speech-to-Text', icon: MicrophoneIcon },
  { id: 'voice-cloning', label: 'Voice Cloning', icon: DocumentDuplicateIcon },
  { id: 'voice-cloning-tts', label: 'Cloned Voice TTS', icon: MusicalNoteIcon },
  { id: 'cloned-voices', label: 'My Cloned Voices', icon: DocumentDuplicateIcon },
  { id: 'translation', label: 'Translation', icon: LanguageIcon },
  { id: 'voice-isolator', label: 'Voice Isolator', icon: ArrowsRightLeftIcon },
  { id: 'audio-files', label: 'Audio Files', icon: FolderIcon },
  { id: 'history', label: 'History', icon: ClockIcon },
];

export const Navigation: React.FC<NavigationProps> = ({ activeTab, setActiveTab }) => {
  const { user } = useAuth();
  console.log('Sidebar user:', user);
  return (
    <nav className="h-full flex flex-col justify-between overflow-hidden bg-transparent">
      <div className="flex-1 overflow-y-auto py-6">
        <div className="px-4 space-y-2">
          {/* EduClone logo/title and subtitle - larger and more prominent */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center select-none p-5 rounded-2xl glass-panel border-white/10 dark:border-white/5 shadow-none"
          >
            <div className="text-3xl font-bold text-gradient">EduClone</div>
            <div className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">AI Voice Platform</div>
          </motion.div>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all duration-300 group relative ${activeTab === tab.id
                    ? 'text-white shadow-lg shadow-primary-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
                  }`}
              >
                {/* Animated background for active tab */}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabBackground"
                    className="absolute inset-0 bg-gradient-to-r from-primary-600 to-indigo-600 rounded-xl"
                    initial={false}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}

                {/* Icon with enhanced styling */}
                <div className="relative z-10">
                  <Icon className={`h-5 w-5 ${activeTab === tab.id ? 'text-white' : 'text-neutral-500 group-hover:text-primary-500 dark:group-hover:text-primary-400'}`} />
                </div>

                {/* Label with enhanced styling */}
                <span className={`font-medium text-left flex-1 relative z-10 ${activeTab === tab.id ? 'text-white' : ''}`}>
                  {tab.label}
                </span>

                {/* Active indicator */}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabDot"
                    className="h-1.5 w-1.5 rounded-full bg-white relative z-10"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};