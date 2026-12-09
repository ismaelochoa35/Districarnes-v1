import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const nextId = useRef(0);

  const showToast = useCallback((message, type = 'success') => {
    if (!message) return;
    nextId.current += 1;
    setToast({ id: nextId.current, message, type });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast ? (
        <Toast
          key={toast.id}
          message={toast.message}
          onDismiss={dismissToast}
          type={toast.type}
        />
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) {
    throw new Error('useToast debe usarse dentro de ToastProvider.');
  }
  return showToast;
}

export default function Toast({ message, onDismiss, type = 'success' }) {
  useEffect(() => {
    if (!message) return undefined;

    const timeout = window.setTimeout(onDismiss, type === 'error' ? 7000 : 4500);
    return () => window.clearTimeout(timeout);
  }, [message, onDismiss, type]);

  if (!message) return null;

  return (
    <div
      className={`merchant-toast merchant-toast--${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <span aria-hidden="true" className="merchant-toast-icon">
        {type === 'error' ? '!' : '✓'}
      </span>
      <p>{message}</p>
      <button
        aria-label="Cerrar notificación"
        className="merchant-toast-close"
        onClick={onDismiss}
        type="button"
      >
        ×
      </button>
    </div>
  );
}
