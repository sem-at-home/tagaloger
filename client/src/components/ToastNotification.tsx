import { useEffect } from 'react';
import './ToastNotification.css';

export interface ToastProps {
  message: string;
  type: 'info' | 'warning' | 'error';
  onDismiss: () => void;
}

export default function ToastNotification({ message, type, onDismiss }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 5000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <div className={`toast toast--${type}`} role="alert" aria-live="polite">
      <span className="toast__message">{message}</span>
      <button
        className="toast__dismiss"
        onClick={onDismiss}
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  );
}
