import React, { createContext, useContext, useState } from 'react';
import { LanguageProfile } from '../types/index';
import { createLanguageManager, LanguageManager } from '../services/languageManager';
import LanguageSelector from '../components/LanguageSelector';

interface LanguageContextValue {
  manager: LanguageManager;
  activeLanguage: LanguageProfile;
  setActiveLanguage: (code: string) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const managerInstance = createLanguageManager();

function hasStoredLanguage(): boolean {
  try {
    return localStorage.getItem('tla_active_language') !== null;
  } catch {
    return false;
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [activeLanguage, setActiveLanguageState] = useState<LanguageProfile>(
    () => managerInstance.getActiveLanguage()
  );
  const [firstLaunch, setFirstLaunch] = useState<boolean>(() => !hasStoredLanguage());

  function setActiveLanguage(code: string) {
    managerInstance.setActiveLanguage(code);
    setActiveLanguageState(managerInstance.getActiveLanguage());
  }

  function handleFirstLaunchSelect(code: string) {
    setActiveLanguage(code);
    setFirstLaunch(false);
  }

  if (firstLaunch) {
    const languages = managerInstance.getSupportedLanguages();
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg, #f8f9fa)',
          zIndex: 9999,
          gap: '1.5rem',
          padding: '2rem',
        }}
      >
        <h1 style={{ margin: 0 }}>Choose a Language to Learn</h1>
        <p style={{ margin: 0, color: '#666' }}>Select the language you want to study.</p>
        <LanguageSelector
          languages={languages}
          activeLanguage={languages[0]}
          onSelect={handleFirstLaunchSelect}
        />
      </div>
    );
  }

  return (
    <LanguageContext.Provider value={{ manager: managerInstance, activeLanguage, setActiveLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within a LanguageProvider');
  return ctx;
}
