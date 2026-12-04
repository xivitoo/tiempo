import {Download, Share, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {BackToSuiteButton} from './BackToSuiteButton';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({compact = false}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Instalar aplicación Tiempo by XivIoT"
        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-neutral-900 px-3.5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className={compact ? 'hidden sm:inline' : ''}>Instalar</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Instalar en iPhone o iPad"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-neutral-800 hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className={compact ? 'hidden sm:inline' : ''}>Instalar</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-[#171717]">
              <div className="flex items-start justify-between gap-3">
                <h2
                  id="ios-install-title"
                  className="text-lg font-semibold text-neutral-900 dark:text-white"
                >
                  Instalar Tiempo by XivIoT en iOS
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía de instalación"
                  className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-4 space-y-3 text-sm text-neutral-600 dark:text-neutral-300">
                <li className="flex items-center gap-2.5">
                  <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
                    1.
                  </span>
                  <span>
                    Pulsa el botón <strong className="inline-flex items-center gap-1">Compartir <Share className="h-3.5 w-3.5 inline" /></strong> en la barra inferior de Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
                    2.
                  </span>
                  <span>
                    Desliza hacia abajo y selecciona <strong>Añadir a pantalla de inicio</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
                    3.
                  </span>
                  <span>Confirma pulsando <strong>Añadir</strong> arriba a la derecha.</span>
                </li>
              </ol>

              <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <BackToSuiteButton className="w-full sm:w-auto" />
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] flex-1 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors cursor-pointer dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
