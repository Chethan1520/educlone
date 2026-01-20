import { translationAPI } from '../../services/api';
import React, { useState, useRef } from 'react';
import Select, { SingleValue } from 'react-select';
import { motion } from 'framer-motion';
import { LanguageIcon, DocumentArrowUpIcon } from '@heroicons/react/24/outline';
import { LANGUAGE_NAMES } from '../../constants/voices';
import { useTheme } from '../../contexts/ThemeContext';

export const TranslationPanel: React.FC = () => {
  const { mode } = useTheme();
  const isDark = mode === 'dark';
  const [sourceText, setSourceText] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('');
  const [translation, setTranslation] = useState('');
  const [loading, setLoading] = useState(false);
  const [detectedLanguage, setDetectedLanguage] = useState('');
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  
  // Translation is handled on form submit via handleSubmit

  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check if it's a supported file type
      const supportedTypes = ['text/plain', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      const supportedExtensions = ['txt', 'pdf', 'docx'];
      
      const fileExtension = file.name.toLowerCase().split('.').pop() || '';
      const isSupportedType = supportedTypes.includes(file.type) || supportedExtensions.includes(fileExtension);
      
      if (!isSupportedType) {
        setError('Unsupported file format. Please upload .txt, .pdf, or .docx files.');
        return;
      }
      
      // For text files, read directly
      if (file.type === 'text/plain' || fileExtension === 'txt') {
        const text = await file.text();
        setSourceText(text);
        setFileName(file.name);
        return;
      }
      
      // For PDF and DOCX files, we'll process them on the backend
      setFileName(file.name);
      setSourceText(''); // Clear text input when file is selected
    }
  };

  // Handle form submission with file
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if ((!sourceText.trim() && !fileName) || !targetLanguage) return;
    
    setLoading(true);
    setError('');
    setTranslation('');
    
    try {
      // If we have a file selected but no text, send the file to the backend
      if (fileName && !sourceText.trim() && fileInputRef.current?.files?.[0]) {
        const file = fileInputRef.current.files[0];
        
        // Create FormData and send to backend
        const formData = new FormData();
        formData.append('document', file);
        formData.append('targetLanguage', targetLanguage);
        
        // Use the API service method for document translation
        const result = await translationAPI.translateDocument(formData);
        
        if (result.error) {
          setError(result.error);
          console.error('Translation service error:', result.details || result.error);
        } else {
          setTranslation(result.translation || '');
          setDetectedLanguage(result.detectedLanguage || '');
        }
      } else {
        // Regular text translation
        const result = await translationAPI.translateText({
          text: sourceText,
          targetLanguage
        });
        
        if (result.error) {
          setError(result.error);
          console.error('Translation service error:', result.details || result.error);
        } else {
          setTranslation(result.translation || '');
          setDetectedLanguage(result.detectedLanguage || '');
        }
      }
    } catch (error: unknown) {
      console.error('Translation failed:', error);
      setError('Failed to connect to translation service. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Build language options for react-select
  const languageOptions = Object.entries(LANGUAGE_NAMES).map(([code, name]) => ({ 
    value: code, 
    label: name 
  }));
  
  const selectedLanguageOption = targetLanguage 
    ? languageOptions.find(option => option.value === targetLanguage) 
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3 mb-6">
        <LanguageIcon className="h-8 w-8 text-indigo-600" />
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Translation</h2>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg"
      >
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Source Text
                </label>
                <div className="space-y-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    type="button"
                    className="w-full flex items-center justify-center space-x-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:border-indigo-500 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <DocumentArrowUpIcon className="h-4 w-4 text-gray-500" />
                    <span className="text-sm text-gray-700 dark:text-gray-300">Upload document (.txt, .pdf, .docx)</span>
                  </motion.button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.pdf,.docx"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {fileName && (
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Selected file: {fileName}
                      <button
                        type="button"
                        onClick={() => {
                          setFileName('');
                          if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                          }
                        }}
                        className="ml-2 text-red-500 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <textarea
                    value={sourceText}
                    onChange={(e) => {
                      setSourceText(e.target.value);
                      // Clear file selection if user starts typing
                      if (e.target.value.trim() && fileName) {
                        setFileName('');
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }
                    }}
                    placeholder="Enter text to translate or upload a document..."
                    rows={8}
                    className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 resize-none"
                    disabled={!!fileName} // Disable text input when file is selected
                  />
                </div>
                {detectedLanguage && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                    Detected: {LANGUAGE_NAMES[detectedLanguage as keyof typeof LANGUAGE_NAMES] || detectedLanguage}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Target Language
                </label>
                <Select
                  options={languageOptions}
                  value={selectedLanguageOption}
                  onChange={(option: SingleValue<{ value: string; label: string }>) => setTargetLanguage(option?.value || '')}
                  classNamePrefix="react-select"
                  className="w-full"
                  isSearchable
                  isClearable
                  placeholder="Select language"
                  noOptionsMessage={() => "No languages found"}
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      backgroundColor: isDark ? '#374151' : '#ffffff',
                      borderColor: isDark ? '#4b5563' : '#d1d5db',
                      borderRadius: '0.5rem',
                      minHeight: '48px',
                      boxShadow: state.isFocused ? '0 0 0 2px #6366f1' : 'none',
                      borderWidth: '1px',
                      '&:hover': {
                        borderColor: isDark ? '#6b7280' : '#9ca3af',
                      },
                    }),
                    menu: (base) => ({
                      ...base,
                      backgroundColor: isDark ? '#374151' : '#ffffff',
                      border: isDark ? '1px solid #4b5563' : '1px solid #d1d5db',
                      borderRadius: '0.5rem',
                      zIndex: 50,
                      marginTop: '1px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
                    }),
                    menuList: (base) => ({
                      ...base,
                      padding: '4px',
                      maxHeight: '200px',
                      borderRadius: '0.5rem',
                      backgroundColor: isDark ? '#374151' : '#ffffff',
                    }),
                    option: (base, state) => ({
                      ...base,
                      backgroundColor: state.isSelected
                        ? '#6366f1'
                        : state.isFocused
                          ? (isDark ? '#4b5563' : '#f3f4f6')
                          : (isDark ? '#374151' : '#ffffff'),
                      color: state.isSelected
                        ? '#ffffff'
                        : (isDark ? '#f9fafb' : '#111827'),
                      padding: '8px 12px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                      margin: '2px',
                      borderRadius: '4px',
                      '&:active': {
                        backgroundColor: state.isSelected ? '#6366f1' : (isDark ? '#4b5563' : '#e5e7eb'),
                      },
                    }),
                    singleValue: (base) => ({
                      ...base,
                      color: isDark ? '#f9fafb' : '#111827',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                    }),
                    input: (base) => ({
                      ...base,
                      color: isDark ? '#f9fafb' : '#111827',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                    }),
                    placeholder: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                    }),
                    valueContainer: (base) => ({
                      ...base,
                      padding: '8px 12px',
                    }),
                    indicatorSeparator: (base) => ({
                      ...base,
                      backgroundColor: isDark ? '#4b5563' : '#d1d5db',
                    }),
                    dropdownIndicator: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      padding: '8px',
                      '&:hover': {
                        color: isDark ? '#f9fafb' : '#111827',
                      },
                    }),
                    clearIndicator: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      padding: '8px',
                      '&:hover': {
                        color: isDark ? '#f9fafb' : '#111827',
                      },
                    }),
                    noOptionsMessage: (base) => ({
                      ...base,
                      color: isDark ? '#9ca3af' : '#6b7280',
                      fontSize: '14px',
                      fontWeight: '400',
                      lineHeight: '1.5',
                      padding: '8px 12px',
                    }),
                  }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Translation
                </label>
                <div className="relative">
                  <textarea
                    value={translation}
                    readOnly
                    placeholder={error ? error : "Translation will appear here..."}
                    rows={8}
                    className={`w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white resize-none ${
                      error ? 'border-red-300 dark:border-red-600 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400' : ''
                    }`}
                  />
                  {translation && !error && (
                    <motion.button
                      onClick={() => {
                        navigator.clipboard.writeText(translation);
                      }}
                      whileHover={{ scale: 1.1 }}
                      className="absolute top-3 right-3 p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                      title="Copy translation to clipboard"
                      type="button"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v4m-9 4h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z" />
                      </svg>
                    </motion.button>
                  )}
                </div>
                {error && (
                  <div className="mt-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <p className="text-sm text-red-600 dark:text-red-400">
                      <strong>Error:</strong> {error}
                    </p>
                    <p className="text-xs text-red-500 dark:text-red-500 mt-1">
                      Please check if the translation service is properly configured.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <motion.button
              type="submit"
              disabled={loading || ((!sourceText.trim() && !fileName) || !targetLanguage)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold disabled:opacity-50 transition-all shadow-lg hover:shadow-xl"
            >
              <div className="flex items-center justify-center space-x-2">
                <LanguageIcon className="h-5 w-5" />
                <span>{loading ? 'Translating...' : 'Translate Text'}</span>
              </div>
            </motion.button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};