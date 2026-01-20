import React, { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';

interface GlobalErrorContextType {
    hasError: boolean;
    refreshKey: number;
    triggerError: () => void;
    clearError: () => void;
    refresh: () => void;
}

const GlobalErrorContext = createContext<GlobalErrorContextType | undefined>(undefined);

export const GlobalErrorProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [hasError, setHasError] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const triggerError = useCallback(() => {
        setHasError(true);
    }, []);

    const clearError = useCallback(() => {
        setHasError(false);
    }, []);

    const refresh = useCallback(() => {
        setHasError(false);
        setRefreshKey(prev => prev + 1);
    }, []);

    useEffect(() => {
        const handleApiError = () => {
            triggerError();
        };

        if (typeof window !== 'undefined') {
            window.addEventListener('EDUCLONE_API_ERROR', handleApiError);
            return () => {
                window.removeEventListener('EDUCLONE_API_ERROR', handleApiError);
            };
        }
    }, [triggerError]);

    return (
        <GlobalErrorContext.Provider value={{ hasError, refreshKey, triggerError, clearError, refresh }}>
            {children}
        </GlobalErrorContext.Provider>
    );
};

export const useGlobalError = () => {
    const context = useContext(GlobalErrorContext);
    if (context === undefined) {
        throw new Error('useGlobalError must be used within a GlobalErrorProvider');
    }
    return context;
};
