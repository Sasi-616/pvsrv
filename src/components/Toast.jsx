import { createContext, useCallback, useContext, useState } from 'react';
import { ToastTick } from './Icons.jsx';

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const show = useCallback(msg => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, msg }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toast-container" id="toastContainer" aria-live="polite">
        {toasts.map(t => <div key={t.id} className="toast show"><ToastTick /><span>{t.msg}</span></div>)}
      </div>
    </ToastContext.Provider>
  );
}
