import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

type Tone = 'success' | 'error' | 'info';
interface ToastItem {
  id: string;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<((message: string, tone?: Tone) => void) | null>(null);

const toneStyles: Record<Tone, string> = {
  success: 'border-success/60 text-on-surface',
  error: 'border-error/60 text-on-surface',
  info: 'border-electric-cyan/60 text-on-surface',
};
const toneIcons: Record<Tone, string> = {
  success: 'check_circle',
  error: 'error',
  info: 'info',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<number[]>([]);

  const toast = useCallback((message: string, tone: Tone = 'success') => {
    const id = crypto.randomUUID();
    setItems((current) => [...current.slice(-3), { id, message, tone }]);
    const timer = window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, 3800);
    timers.current.push(timer);
  }, []);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const value = useMemo(() => toast, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 bottom-24 z-[60] flex flex-col items-end gap-gutter-sm sm:inset-x-auto sm:bottom-6 sm:right-6 xl:bottom-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex animate-fade-up items-center gap-gutter-sm rounded-full border bg-surface-container-high/95 px-gutter-md py-gutter-sm shadow-xl backdrop-blur ${toneStyles[item.tone]}`}
          >
            <span
              className={`material-symbols-outlined text-title-md ${
                item.tone === 'success'
                  ? 'text-success'
                  : item.tone === 'error'
                    ? 'text-error'
                    : 'text-electric-cyan'
              }`}
              aria-hidden="true"
            >
              {toneIcons[item.tone]}
            </span>
            <span className="font-body text-body-md">{item.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
