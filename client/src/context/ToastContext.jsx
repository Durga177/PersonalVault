import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const toast = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID();
    setItems((s) => [...s, { id, message, type }]);
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), type === 'error' ? 6000 : 3500);
  }, []);
  const Icon = { success: CheckCircle2, error: AlertCircle, info: Info };
  const color = { success: 'text-emerald-600', error: 'text-red-600', info: 'text-accent' };
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="fixed bottom-20 md:bottom-6 right-4 left-4 md:left-auto z-[100] flex flex-col gap-2 md:w-96 pointer-events-none" role="status" aria-live="polite">
        {items.map((t) => {
          const I = Icon[t.type] || Info;
          return (
            <div key={t.id} className="pointer-events-auto card px-4 py-3 flex items-start gap-3 text-sm shadow-lg">
              <I className={`h-5 w-5 shrink-0 mt-0.5 ${color[t.type]}`} />
              <span className="flex-1 break-words">{t.message}</span>
              <button className="text-muted hover:text-ink" aria-label="Dismiss" onClick={() => setItems((s) => s.filter((x) => x.id !== t.id))}><X className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </Ctx.Provider>
  );
}
