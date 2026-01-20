import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { GlobalErrorProvider, useGlobalError } from './contexts/GlobalErrorContext';
import { ToastContainer } from './components/Common/Toast';
import { Header } from './components/Layout/Header';
import { Navigation } from './components/Layout/Navigation';
import { AuthWrapper } from './components/Auth/AuthWrapper';
import { TTSPanel } from './components/Features/TTSPanel';
import { STTPanel } from './components/Features/STTPanel';
import { VoiceCloningPanel } from './components/Features/VoiceCloningPanel';
import { VoiceCloningTTSPanel } from './components/Features/VoiceCloningTTSPanel';
import { ClonedVoicesPanel } from './components/Features/ClonedVoicesPanel';
import { AudioFileManager } from './components/Features/AudioFileManager';
import { TranslationPanel } from './components/Features/TranslationPanel';
import { VoiceIsolatorPanel } from './components/Features/VoiceIsolatorPanel';
import { HistoryPanel } from './components/Features/HistoryPanel';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';

// ToastContainerWrapper component to access toast context
const ToastContainerWrapper: React.FC = () => {
  const { toasts, removeToast } = useToast();

  return (
    <ToastContainer
      toasts={toasts}
      onClose={removeToast}
    />
  );
};

const MainApp: React.FC = () => {
  const { user, loading } = useAuth();
  const { refreshKey } = useGlobalError();
  const [activeTab, setActiveTab] = useState('tts');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  // Check if we're on mobile
  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 1024);
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
    };

    checkIsMobile();
    window.addEventListener('resize', checkIsMobile);
    return () => window.removeEventListener('resize', checkIsMobile);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-neutral-50 to-neutral-100 dark:from-neutral-900 dark:to-neutral-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold gradient-text">
            Loading EduClone...
          </h2>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthWrapper />;
  }

  const renderActivePanel = () => {
    switch (activeTab) {
      case 'tts':
        return <TTSPanel />;
      case 'stt':
        return <STTPanel />;
      case 'voice-cloning':
        return <VoiceCloningPanel setActiveTab={setActiveTab} />;
      case 'voice-cloning-tts':
        return <VoiceCloningTTSPanel />;
      case 'cloned-voices':
        return <ClonedVoicesPanel />;
      case 'audio-files':
        return <AudioFileManager />;
      case 'translation':
        return <TranslationPanel />;
      case 'voice-isolator':
        return <VoiceIsolatorPanel />;
      case 'history':
        return <HistoryPanel />;
      default:
        return <TTSPanel />;
    }
  };

  // Get breadcrumb title
  const getBreadcrumbTitle = () => {
    const tab = tabs.find(t => t.id === activeTab);
    return tab ? tab.label : activeTab.replace(/-/g, ' ');
  };

  const tabs = [
    { id: 'tts', label: 'Text-to-Speech' },
    { id: 'stt', label: 'Speech-to-Text' },
    { id: 'voice-cloning', label: 'Voice Cloning' },
    { id: 'voice-cloning-tts', label: 'Cloned Voice TTS' },
    { id: 'cloned-voices', label: 'My Cloned Voices' },
    { id: 'translation', label: 'Translation' },
    { id: 'voice-isolator', label: 'Voice Isolator' },
    { id: 'audio-files', label: 'Audio Files' },
    { id: 'history', label: 'History' },
  ];

  return (
    <div className="h-screen bg-[var(--color-bg-main)] text-[var(--color-text-main)] flex flex-col overflow-hidden selection:bg-primary-500/30">
      <Header />
      <div className="flex flex-1 overflow-hidden relative">
        {/* Mobile sidebar overlay */}
        {isMobile && sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`glass-panel border-r-0 h-full flex-shrink-0 z-30 fixed lg:static lg:translate-x-0 transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1) ${sidebarOpen ? 'translate-x-0 w-72' : '-translate-x-full w-72'
            }`}
        >
          <div className="flex flex-col h-full">
            <div className="lg:hidden flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="text-xl font-bold gradient-text">EduClone</h2>
              <button
                onClick={() => setSidebarOpen(false)}
                className="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <XMarkIcon className="h-6 w-6 text-neutral-600 dark:text-neutral-400" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto bg-[var(--color-bg-secondary)]/50 relative z-10 scrollbar-hide">
          <div className="p-4 md:p-6">
            <div className="max-w-7xl mx-auto">
              {/* Breadcrumbs */}
              <div className="mb-6">
                <nav className="flex" aria-label="Breadcrumb">
                  <ol className="inline-flex items-center space-x-1 md:space-x-3">
                    <li className="inline-flex items-center">
                      <a href="#" className="inline-flex items-center text-sm font-medium text-neutral-700 hover:text-primary-600 dark:text-neutral-400 dark:hover:text-white">
                        Home
                      </a>
                    </li>
                    <li aria-current="page">
                      <div className="flex items-center">
                        <svg className="w-3 h-3 text-neutral-400 mx-1" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 6 10">
                          <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m1 9 4-4-4-4" />
                        </svg>
                        <span className="ml-1 text-sm font-medium text-neutral-900 dark:text-white md:ml-2">
                          {getBreadcrumbTitle()}
                        </span>
                      </div>
                    </li>
                  </ol>
                </nav>
              </div>

              {/* Mobile menu button */}
              {isMobile && (
                <div className="flex items-center mb-4">
                  <button
                    onClick={() => setSidebarOpen(true)}
                    className="p-2 rounded-lg bg-white dark:bg-neutral-800 shadow-sm mr-3"
                  >
                    <Bars3Icon className="h-6 w-6 text-neutral-600 dark:text-neutral-400" />
                  </button>
                  <h1 className="text-2xl font-bold text-neutral-900 dark:text-white capitalize">
                    {activeTab.replace(/-/g, ' ')}
                  </h1>
                </div>
              )}

              <motion.div
                key={`${activeTab}-${refreshKey}`}
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.98 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="glass-panel p-6 md:p-8 rounded-3xl shadow-2xl shadow-black/5"
              >
                {renderActivePanel()}
              </motion.div>
            </div>
          </div>
        </main>

        {/* Toast Container */}
        <ToastContainerWrapper />
      </div>
    </div>
  );
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <GlobalErrorProvider>
          <ToastProvider>
            <MainApp />
          </ToastProvider>
        </GlobalErrorProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;