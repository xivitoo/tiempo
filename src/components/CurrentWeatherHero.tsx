import {Navigation, RefreshCw, Star} from 'lucide-react';
import type {ResolvedWeatherView, WeatherLocation} from '../types/weather';
import {
  degreesToCardinal,
  describeWmoCode,
  formatHourLabel,
  getUvLevelInfo,
} from '../utils/wmo';
import {WeatherIcon} from './WeatherIcon';

interface CurrentWeatherHeroProps {
  location: WeatherLocation;
  view: ResolvedWeatherView;
  isFavorite: boolean;
  isRefreshing: boolean;
  isOnline: boolean;
  onToggleFavorite: (loc: WeatherLocation) => void;
  onRefresh: () => void;
}

export function CurrentWeatherHero({
  location,
  view,
  isFavorite,
  isRefreshing,
  isOnline,
  onToggleFavorite,
  onRefresh,
}: CurrentWeatherHeroProps) {
  const {
    effectiveCurrent,
    todayMax,
    todayMin,
    currentPrecipitationProb,
    currentPrecipitationMm,
    todaySunrise,
    todaySunset,
    localTimeFormatted,
  } = view;

  const wmo = describeWmoCode(effectiveCurrent.weatherCode, effectiveCurrent.isDay);
  const cardinal = degreesToCardinal(effectiveCurrent.windDirection);
  const uvInfo = getUvLevelInfo(effectiveCurrent.uvIndex);
  const regionSubtitle = [location.admin1, location.country].filter(Boolean).join(' · ');

  return (
    <section
      aria-label="Tiempo actual"
      className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7 dark:border-neutral-800 dark:bg-[#171717]"
    >
      {/* Header row: Location + actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-white text-balance">
              {location.name}
            </h1>
            <span className="font-mono-tabular text-sm text-neutral-500 dark:text-neutral-400">
              {localTimeFormatted}
            </span>
          </div>
          {regionSubtitle && (
            <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 truncate">
              {regionSubtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(location)}
            aria-label={isFavorite ? 'Quitar de favoritas' : 'Guardar en favoritas'}
            className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-[#171717] dark:text-neutral-200 dark:hover:bg-neutral-800'
            }`}
          >
            <Star
              className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isFavorite ? 'Favorita' : 'Guardar'}</span>
          </button>

          {isOnline && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Actualizar previsión"
              title="Actualizar previsión"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 disabled:opacity-50 transition-colors cursor-pointer dark:border-neutral-700 dark:bg-[#171717] dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <RefreshCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {/* Main temperature & sky condition */}
      <div className="mt-7 flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-6 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center gap-5">
          <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-neutral-100 dark:bg-neutral-800/80 shrink-0">
            <WeatherIcon iconKey={wmo.iconKey} className="h-10 w-10 sm:h-12 sm:w-12" />
          </div>
          <div>
            <div className="font-mono-tabular text-5xl sm:text-6xl font-bold tracking-tight text-neutral-900 dark:text-white leading-none">
              {Math.round(effectiveCurrent.temperature)}°C
            </div>
            <p className="mt-2 text-base sm:text-lg font-medium text-neutral-800 dark:text-neutral-200">
              {wmo.label}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-neutral-600 dark:text-neutral-300">
          <div>
            <span>Sensación </span>
            <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
              {Math.round(effectiveCurrent.apparentTemperature)}°
            </span>
          </div>
          <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">
            ·
          </span>
          <div>
            <span>Máx </span>
            <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
              {Math.round(todayMax)}°
            </span>
            <span className="mx-1.5 text-neutral-400">/</span>
            <span>Mín </span>
            <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
              {Math.round(todayMin)}°
            </span>
          </div>
        </div>
      </div>

      {/* Compact 4-metric strip separated by hairline borders */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Wind */}
        <div className="flex flex-col justify-between">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Viento
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-tabular text-xl font-semibold text-neutral-900 dark:text-white">
              {Math.round(effectiveCurrent.windSpeed)} km/h
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300">
            <Navigation
              className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400 shrink-0"
              style={{transform: `rotate(${effectiveCurrent.windDirection}deg)`}}
              aria-hidden="true"
            />
            <span className="font-mono-tabular">Dirección {cardinal}</span>
          </div>
        </div>

        {/* UV Index */}
        <div className="flex flex-col justify-between">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Índice UV
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-tabular text-xl font-semibold text-neutral-900 dark:text-white">
              {effectiveCurrent.uvIndex.toFixed(1)}
            </span>
            <span className={`text-xs font-semibold ${uvInfo.textColor}`}>{uvInfo.label}</span>
          </div>
          <div
            className="mt-2 h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`h-full rounded-full ${uvInfo.barColor}`}
              style={{width: `${uvInfo.percent}%`}}
            />
          </div>
        </div>

        {/* Rain probability */}
        <div className="flex flex-col justify-between">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Lluvia ahora
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-tabular text-xl font-semibold text-neutral-900 dark:text-white">
              {Math.round(currentPrecipitationProb)}%
            </span>
            <span className="font-mono-tabular text-xs text-neutral-500 dark:text-neutral-400">
              {currentPrecipitationMm.toFixed(1)} mm
            </span>
          </div>
          <div
            className="mt-2 h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-sky-500 dark:bg-sky-400"
              style={{width: `${Math.max(4, Math.min(100, currentPrecipitationProb))}%`}}
            />
          </div>
        </div>

        {/* Humidity & Sun */}
        <div className="flex flex-col justify-between">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Humedad y sol
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-tabular text-xl font-semibold text-neutral-900 dark:text-white">
              {Math.round(effectiveCurrent.relativeHumidity)}%
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">relativa</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 font-mono-tabular">
            <span>Amanecer {formatHourLabel(todaySunrise)}</span>
            <span aria-hidden="true">·</span>
            <span>Ocaso {formatHourLabel(todaySunset)}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
