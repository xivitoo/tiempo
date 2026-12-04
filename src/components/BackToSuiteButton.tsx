import {ArrowLeft} from 'lucide-react';

interface BackToSuiteButtonProps {
  compact?: boolean;
  className?: string;
}

export function BackToSuiteButton({compact = false, className = ''}: BackToSuiteButtonProps) {
  const sizeClass = compact
    ? 'min-h-[36px] px-2.5 py-1.5 text-xs'
    : 'min-h-[44px] px-3 py-2 text-xs sm:text-sm';

  return (
    <a
      href="https://xivitoo.github.io/"
      aria-label="Volver a la Suite"
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 font-medium text-neutral-800 hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100 dark:hover:bg-neutral-700 ${sizeClass} ${className}`}
    >
      <ArrowLeft className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'} aria-hidden="true" />
      <span>Volver a la Suite</span>
    </a>
  );
}
