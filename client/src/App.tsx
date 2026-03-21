import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar';
import Dashboard from './pages/Dashboard';
import LessonList from './pages/LessonList';
import LessonPlayer from './pages/LessonPlayer';
import VocabularyPage from './pages/VocabularyPage';
import ReviewSession from './pages/ReviewSession';
import ToastNotification from './components/ToastNotification';
import { initEditDatabase } from './services/exerciseEditStore';

interface ToastState {
  message: string;
  type: 'info' | 'warning' | 'error';
}

export default function App() {
  const [toast, setToast] = useState<ToastState | null>(null);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    initEditDatabase().catch(() => {
      window.dispatchEvent(new CustomEvent('app-toast', { detail: { message: 'Exercise editing is unavailable.', type: 'warning' } }));
    });
  }, []);

  useEffect(() => {
    function handleToastEvent(e: Event) {
      const detail = (e as CustomEvent<{ message: string; type: 'info' | 'warning' | 'error' }>).detail;
      if (detail?.message) {
        setToast({ message: detail.message, type: detail.type ?? 'info' });
      }
    }
    window.addEventListener('app-toast', handleToastEvent);
    return () => window.removeEventListener('app-toast', handleToastEvent);
  }, []);

  return (
    <BrowserRouter>
      <div className="app">
        <NavBar />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/lessons" element={<LessonList />} />
            <Route path="/lessons/:tier/:id" element={<LessonPlayer />} />
            <Route path="/vocabulary" element={<VocabularyPage />} />
            <Route path="/vocabulary/review" element={<ReviewSession />} />
          </Routes>
        </main>
        {toast && (
          <ToastNotification
            message={toast.message}
            type={toast.type}
            onDismiss={dismissToast}
          />
        )}
      </div>
    </BrowserRouter>
  );
}
