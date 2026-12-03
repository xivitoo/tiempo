import {Droplets, Sun, Wind} from 'lucide-react';
import type {DailyPoint} from '../types/weather';
import {describeWmoCode, formatDayLabel, getUvLevelInfo} from '../utils/wmo';
import {WeatherIcon} from './WeatherIcon';

interface DailyForecastListProps {
  days: DailyPoint[];
  compact?: boolean;
}

export function DailyForecastList({days, compact = false}: DailyForecastListProps) {
  if (days.length === 0) {
    return null;
  }

  const weekMin = Math.min(...days.map((d) => d.temperatureMin));
  const weekMax = Math.max(...days.map((d) => d.temperatureMax));
  const totalSpan = Math.max(1, weekMax - weekMin);

  return (
    <section
      aria-label="Previsión de 7 días"
      className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7 dark:border-neutral-800 dark:bg-[#171717]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
            Previsión próximos {days.length} días
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Rango térmico semanal de{' '}
            <span className="font-mono-tabular font-medium text-neutral-700 dark:text-neutral-300">
              {Math.round(weekMin)}°
            </span>{' '}
            a{' '}
            <span className="font-mono-tabular font-medium text-neutral-700 dark:text-neutral-300">
              {Math.round(weekMax)}°
            </span>
          </p>
        </div>
      </div>

      <div className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
        {days.map((day, idx) => {
          const {primary, secondary} = formatDayLabel(day.date, idx);
          const wmo = describeWmoCode(day.weatherCode, true);
          const uv = getUvLevelInfo(day.uvIndexMax);

          const leftPercent = ((day.temperatureMin - weekMin) / totalSpan) * 100;
          const widthPercent = Math.max(
            6,
            ((day.temperatureMax - day.temperatureMin) / totalSpan) * 100,
          );

          return (
            <div
              key={day.date}
              className="py-3.5 first:pt-2 last:pb-1 grid grid-cols-[minmax(82px,1.1fr)_auto_1fr] sm:grid-cols-[130px_1.2fr_auto_minmax(140px,1.4fr)] items-center gap-3 sm:gap-4"
            >
              {/* Day name */}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-neutral-900 dark:text-white truncate">
                  {primary}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {secondary}
                </div>
              </div>

              {/* Icon + description */}
              <div className="flex items-center gap-2.5 min-w-0">
                <WeatherIcon iconKey={wmo.iconKey} className="h-5 w-5 shrink-0" />
                <span className="hidden sm:inline text-sm text-neutral-700 dark:text-neutral-300 truncate">
                  {wmo.label}
                </span>
              </div>

              {/* Rain, wind, UV metrics */}
              <div className="hidden sm:flex items-center gap-4 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400">
                <span
                  className={`inline-flex items-center gap-1 ${
                    day.precipitationProbabilityMax >= 25
                      ? 'text-sky-600 dark:text-sky-400 font-medium'
                      : ''
                  }`}
                  title="Probabilidad máxima de lluvia"
                >
                  <Droplets className="h-3.5 w-3.5" aria-hidden="true" />
                  {Math.round(day.precipitationProbabilityMax)}%
                </span>

                {!compact && (
                  <>
                    <span
                      className="inline-flex items-center gap-1"
                      title="Viento máximo"
                    >
                      <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                      {Math.round(day.windSpeedMax)} km/h
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${uv.textColor}`}
                      title={`UV máximo: ${uv.label}`}
                    >
                      <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      UV {day.uvIndexMax.toFixed(0)}
                    </span>
                  </>
                )}
              </div>

              {/* Min / Bar / Max */}
              <div className="flex items-center justify-end gap-2.5">
                <span className="sm:hidden font-mono-tabular text-xs text-sky-600 dark:text-sky-400 mr-1">
                  {day.precipitationProbabilityMax >= 15
                    ? `${Math.round(day.precipitationProbabilityMax)}%`
                    : ''}
                </span>
                <span className="font-mono-tabular text-sm text-neutral-500 dark:text-neutral-400 w-8 text-right">
                  {Math.round(day.temperatureMin)}°
                </span>
                <div
                  className="relative h-2 flex-1 min-w-[56px] max-w-[140px] rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden"
                  aria-hidden="true"
                >
                  <div
                    className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-orange-500"
                    style={{
                      left: `${leftPercent}%`,
                      width: `${Math.min(100 - leftPercent, widthPercent)}%`,
                    }}
                  />
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-neutral-900 dark:text-white w-8 text-right">
                  {Math.round(day.temperatureMax)}°
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
