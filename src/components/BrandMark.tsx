import {useState} from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md';
}

export function BrandMark({size = 'md'}: BrandMarkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const logoSrc = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_pd3v51pd3v51pd3v_5d73d6b4.jpg`;

  const boxClass = size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-10 w-10 rounded-xl';

  return (
    <div className="flex items-center gap-3 shrink-0">
      <div
        className={`${boxClass} bg-black border border-neutral-200 dark:border-neutral-800 overflow-hidden shrink-0 flex items-center justify-center`}
      >
        {!imgFailed ? (
          <img
            src={logoSrc}
            alt="Logo de Tiempo by XivIoT"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 text-white"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            aria-hidden="true"
          >
            <circle cx="15" cy="14" r="4" />
            <path d="M6 14h6a3 3 0 0 0 0-6 4 4 0 0 0-7.7-1.1A2.5 2.5 0 0 0 6 14Z" />
          </svg>
        )}
      </div>
      <span className="font-semibold tracking-tight text-neutral-900 dark:text-white whitespace-nowrap shrink-0 text-base sm:text-[17px]">
        Tiempo by XivIoT
      </span>
    </div>
  );
}
