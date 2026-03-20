import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './App.css';
import { LanguageProvider } from './context/LanguageContext';
import { migrateLocalStorageLegacyKeys } from './utils/migration';

const migrationResult = migrateLocalStorageLegacyKeys();
if (!migrationResult.migrated && migrationResult.error) {
  window.dispatchEvent(new CustomEvent('app-toast', { detail: { message: migrationResult.error } }));
}

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </StrictMode>
);
