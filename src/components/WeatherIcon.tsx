import type {WeatherIconKey} from '../utils/wmo';

interface WeatherIconProps {
  iconKey: WeatherIconKey;
  className?: string;
}

export function WeatherIcon({iconKey, className = 'w-6 h-6'}: WeatherIconProps) {
  switch (iconKey) {
    case 'sun':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${className} text-amber-500 dark:text-amber-400`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
        </svg>
      );

    case 'moon':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${className} text-neutral-700 dark:text-neutral-200`}
          aria-hidden="true"
        >
          <path d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z" />
        </svg>
      );

    case 'partly-cloudy-day':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M12 3v1.5M5.6 5.6l1.05 1.05M18.4 5.6l-1.05 1.05M3.5 12H5"
            className="stroke-amber-500 dark:stroke-amber-400"
          />
          <path
            d="M8.5 12a3.5 3.5 0 0 1 6.6-1.6"
            className="stroke-amber-500 dark:stroke-amber-400"
          />
          <path
            d="M7.5 19h9a3.5 3.5 0 0 0 .4-6.98 4.5 4.5 0 0 0-8.65-1.14A3.5 3.5 0 0 0 7.5 19Z"
            className="stroke-neutral-800 dark:stroke-neutral-100"
          />
        </svg>
      );

    case 'partly-cloudy-night':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M17.5 11.5a4 4 0 0 0-4.9-5.1 4 4 0 0 1 2.9 6.6"
            className="stroke-neutral-500 dark:stroke-neutral-400"
          />
          <path
            d="M7 19h9a3.5 3.5 0 0 0 .4-6.98 4.5 4.5 0 0 0-8.65-1.14A3.5 3.5 0 0 0 7 19Z"
            className="stroke-neutral-800 dark:stroke-neutral-100"
          />
        </svg>
      );

    case 'cloudy':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${className} text-neutral-700 dark:text-neutral-200`}
          aria-hidden="true"
        >
          <path d="M6.5 19h10.5a4 4 0 0 0 .65-7.95 5.5 5.5 0 0 0-10.62-1.4A4 4 0 0 0 6.5 19Z" />
        </svg>
      );

    case 'fog':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${className} text-neutral-600 dark:text-neutral-300`}
          aria-hidden="true"
        >
          <path d="M4 10h16M3 14h18M5 18h14" />
          <path d="M7.5 7a4.5 4.5 0 0 1 8.5-1.5" />
        </svg>
      );

    case 'drizzle':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M6.5 15h10.5a3.5 3.5 0 0 0 .5-6.96 5 5 0 0 0-9.65-1.26A3.5 3.5 0 0 0 6.5 15Z"
            className="stroke-neutral-800 dark:stroke-neutral-100"
          />
          <path
            d="M8.5 18.5v1.5M12 18.5v1.5M15.5 18.5v1.5"
            className="stroke-sky-500 dark:stroke-sky-400"
          />
        </svg>
      );

    case 'rain':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M6.5 15h10.5a3.5 3.5 0 0 0 .5-6.96 5 5 0 0 0-9.65-1.26A3.5 3.5 0 0 0 6.5 15Z"
            className="stroke-neutral-800 dark:stroke-neutral-100"
          />
          <path
            d="M8.5 18l-1 3M12.5 18l-1 3M16.5 18l-1 3"
            className="stroke-sky-600 dark:stroke-sky-400"
          />
        </svg>
      );

    case 'snow':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M6.5 14.5h10.5a3.5 3.5 0 0 0 .5-6.96 5 5 0 0 0-9.65-1.26A3.5 3.5 0 0 0 6.5 14.5Z"
            className="stroke-neutral-800 dark:stroke-neutral-100"
          />
          <path
            d="M8.5 18.5h.01M12 19.5h.01M15.5 18.5h.01"
            strokeWidth="2.5"
            className="stroke-sky-400 dark:stroke-sky-300"
          />
        </svg>
      );

    case 'storm':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="M6.5 14.5h10.5a3.5 3.5 0 0 0 .5-6.96 5 5 0 0 0-9.65-1.26A3.5 3.5 0 0 0 6.5 14.5Z"
            className="stroke-neutral-800 dark:stroke-neutral-100"
          />
          <path
            d="M12.5 15.5 10 19h3l-1.5 3"
            className="stroke-amber-500 dark:stroke-amber-400"
          />
        </svg>
      );

    case 'wind':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`${className} text-neutral-700 dark:text-neutral-200`}
          aria-hidden="true"
        >
          <path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2" />
        </svg>
      );
  }
}
