import {X} from 'lucide-react';
import {useCallback, useEffect, useRef, useState} from 'react';

const KOFI_URL = 'https://ko-fi.com/U1D02BMLEE';
const INITIAL_DELAY_MS = 120_000; // 2 minutos
const REPEAT_DELAY_MS = 600_000; // 10 minutos

export function KofiCupIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M17 8h1.5a3 3 0 0 1 0 6H17" />
      <path d="M4 8h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z" />
      <path d="M10.5 11.2c-.6-.7-1.7-.6-2.1.2-.3.7.1 1.6 2.1 2.9 2-1.3 2.4-2.2 2.1-2.9-.4-.8-1.5-.9-2.1-.2Z" />
    </svg>
  );
}

export function KofiFooterButton({className = ''}: {className?: string}) {
  return (
    <a
      href={KOFI_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-neutral-800 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-100 dark:hover:bg-neutral-800 ${className}`}
    >
      <KofiCupIcon className="h-4 w-4 shrink-0" />
      <span>Donación</span>
    </a>
  );
}

export function KofiFloatingToast() {
  const [visible, setVisible] = useState(false);
  const nextShowAtRef = useRef<number>(Date.now() + INITIAL_DELAY_MS);
  const timerRef = useRef<number | null>(null);

  const scheduleNext = useCallback((delayMs: number) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    const target = Date.now() + delayMs;
    nextShowAtRef.current = target;
    timerRef.current = window.setTimeout(() => {
      setVisible(true);
    }, delayMs);
  }, []);

  useEffect(() => {
    scheduleNext(INITIAL_DELAY_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const remaining = nextShowAtRef.current - Date.now();
        if (remaining <= 0) {
          setVisible(true);
          if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current);
            timerRef.current = null;
          }
        } else {
          scheduleNext(remaining);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [scheduleNext]);

  const handleDismiss = () => {
    setVisible(false);
    scheduleNext(REPEAT_DELAY_MS);
  };

  if (!visible) {
    return null;
  }

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-neutral-200 bg-white p-4 shadow-lg dark:border-neutral-800 dark:bg-[#171717]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-neutral-900 dark:text-white">
            Apoya Tiempo by XivIoT
          </p>
          <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
            Sin anuncios ni rastreadores. Si te resulta útil cada día, puedes invitarme a un café.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Cerrar notificación de donación"
          className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleDismiss}
          className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 transition-colors whitespace-nowrap dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
        >
          <KofiCupIcon className="h-4 w-4 shrink-0" />
          <span>Donación</span>
        </a>

        <button
          type="button"
          onClick={handleDismiss}
          className="min-h-[44px] inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Ahora no
        </button>
      </div>
    </aside>
  );
}
