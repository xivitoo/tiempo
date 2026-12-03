import {useMemo, useRef, useState} from 'react';
import type {HourlyPoint} from '../types/weather';
import {describeWmoCode, formatHourLabel} from '../utils/wmo';
import {WeatherIcon} from './WeatherIcon';

interface HourlyChartProps {
  hours: HourlyPoint[];
}

export function HourlyChart({hours}: HourlyChartProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, hours.length - 1));
  const activeHour = hours[safeIndex];

  const chartGeometry = useMemo(() => {
    if (hours.length === 0) {
      return null;
    }

    const width = 760;
    const height = 210;
    const padLeft = 36;
    const padRight = 18;
    const padTop = 24;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const temps = hours.map((h) => h.temperature);
    const minTemp = Math.floor(Math.min(...temps)) - 1;
    const maxTemp = Math.ceil(Math.max(...temps)) + 1;
    const tempSpan = Math.max(2, maxTemp - minTemp);

    const stepX = hours.length > 1 ? plotW / (hours.length - 1) : plotW;

    const points = hours.map((h, idx) => {
      const x = padLeft + idx * stepX;
      const yTemp = padTop + ((maxTemp - h.temperature) / tempSpan) * plotH;
      const rainHeight = Math.max(0, Math.min(100, h.precipitationProbability)) * 0.01 * (plotH * 0.55);
      const yRain = padTop + plotH - rainHeight;
      return {x, yTemp, yRain, rainHeight, hour: h};
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.yTemp.toFixed(1)}`)
      .join(' ');

    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(
            1,
          )} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : '';

    const gridTemps = [minTemp, Math.round((minTemp + maxTemp) / 2), maxTemp];

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      minTemp,
      maxTemp,
      tempSpan,
      stepX,
      points,
      linePath,
      areaPath,
      gridTemps,
    };
  }, [hours]);

  const handlePointer = (clientX: number) => {
    if (!svgRef.current || !chartGeometry || hours.length === 0) {
      return;
    }
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * chartGeometry.width;
    const idx = Math.round((relX - chartGeometry.padLeft) / chartGeometry.stepX);
    const clamped = Math.max(0, Math.min(hours.length - 1, idx));
    setActiveIndex(clamped);
  };

  if (!chartGeometry || !activeHour) {
    return null;
  }

  const activePoint = chartGeometry.points[safeIndex];
  const activeWmo = describeWmoCode(activeHour.weatherCode, activeHour.isDay);

  return (
    <section
      aria-label="Evolución por horas"
      className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7 dark:border-neutral-800 dark:bg-[#171717]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
            Evolución por horas
          </h2>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Próximas {hours.length} horas · Temperatura (°C) y probabilidad de lluvia (%)
          </p>
        </div>

        {/* Active inspection readout */}
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-[#fafafa] px-3.5 py-2 text-xs dark:border-neutral-800 dark:bg-[#0f0f0f]">
          <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
            {formatHourLabel(activeHour.time)}
          </span>
          <WeatherIcon iconKey={activeWmo.iconKey} className="h-4 w-4 shrink-0" />
          <span className="font-mono-tabular font-semibold text-neutral-900 dark:text-white">
            {Math.round(activeHour.temperature)}°C
          </span>
          <span className="text-neutral-500 dark:text-neutral-400 font-mono-tabular">
            ST {Math.round(activeHour.apparentTemperature)}°
          </span>
          <span className="text-sky-600 dark:text-sky-400 font-mono-tabular">
            Lluvia {Math.round(activeHour.precipitationProbability)}%
          </span>
          <span className="hidden sm:inline text-neutral-500 dark:text-neutral-400 font-mono-tabular">
            Viento {Math.round(activeHour.windSpeed)} km/h
          </span>
        </div>
      </div>

      {/* Interactive SVG combined chart */}
      <div className="mt-5 w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
          className="w-full h-48 sm:h-56 select-none touch-pan-y cursor-crosshair"
          role="img"
          aria-label="Gráfico interactivo de temperatura y lluvia por horas"
          onPointerDown={(e) => handlePointer(e.clientX)}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' || e.buttons > 0) {
              handlePointer(e.clientX);
            }
          }}
        >
          <defs>
            <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.16" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Horizontal reference lines */}
          {chartGeometry.gridTemps.map((tempVal) => {
            const y =
              chartGeometry.padTop +
              ((chartGeometry.maxTemp - tempVal) / chartGeometry.tempSpan) * chartGeometry.plotH;
            return (
              <g key={tempVal}>
                <line
                  x1={chartGeometry.padLeft}
                  x2={chartGeometry.width - chartGeometry.padRight}
                  y1={y}
                  y2={y}
                  className="stroke-neutral-200 dark:stroke-neutral-800"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />
                <text
                  x={chartGeometry.padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-neutral-400 dark:fill-neutral-500 font-mono-tabular text-[11px]"
                >
                  {tempVal}°
                </text>
              </g>
            );
          })}

          {/* Rain probability bars */}
          {chartGeometry.points.map((p, idx) => {
            const barWidth = Math.max(6, Math.min(18, chartGeometry.stepX * 0.45));
            const isSelected = idx === safeIndex;
            return (
              <rect
                key={p.hour.time}
                x={p.x - barWidth / 2}
                y={p.yRain}
                width={barWidth}
                height={Math.max(0, p.rainHeight)}
                rx="3"
                className={
                  isSelected
                    ? 'fill-sky-500/75 dark:fill-sky-400/80'
                    : 'fill-sky-500/25 dark:fill-sky-400/25'
                }
              />
            );
          })}

          {/* Temperature area & line */}
          {chartGeometry.areaPath && (
            <path
              d={chartGeometry.areaPath}
              fill="url(#tempAreaGrad)"
              className="text-neutral-900 dark:text-white"
            />
          )}
          <path
            d={chartGeometry.linePath}
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-neutral-900 dark:stroke-white"
          />

          {/* Selected crosshair & marker */}
          {activePoint && (
            <g>
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={chartGeometry.padTop}
                y2={chartGeometry.padTop + chartGeometry.plotH}
                strokeWidth="1"
                strokeDasharray="2 3"
                className="stroke-neutral-400 dark:stroke-neutral-500"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.yTemp}
                r="5"
                className="fill-white stroke-neutral-900 dark:fill-[#171717] dark:stroke-white"
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* X-axis hour ticks every 3 hours */}
          {chartGeometry.points.map((p, idx) => {
            if (idx % 3 !== 0 && idx !== chartGeometry.points.length - 1) {
              return null;
            }
            return (
              <text
                key={`lbl-${p.hour.time}`}
                x={p.x}
                y={chartGeometry.height - 8}
                textAnchor="middle"
                className={`font-mono-tabular text-[11px] ${
                  idx === safeIndex
                    ? 'fill-neutral-900 dark:fill-white font-semibold'
                    : 'fill-neutral-400 dark:fill-neutral-500'
                }`}
              >
                {formatHourLabel(p.hour.time)}
              </text>
            );
          })}
        </svg>
      </div>

      {/* Scrollable hourly strip */}
      <div
        className="mt-4 flex gap-2 overflow-x-auto pb-2 no-scrollbar"
        role="listbox"
        aria-label="Detalle por horas"
      >
        {hours.map((hour, idx) => {
          const wmo = describeWmoCode(hour.weatherCode, hour.isDay);
          const isSelected = idx === safeIndex;
          return (
            <button
              key={hour.time}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => setActiveIndex(idx)}
              className={`min-w-[82px] min-h-[44px] flex flex-col items-center justify-between gap-2 rounded-xl border px-3 py-3 text-center transition-colors shrink-0 cursor-pointer ${
                isSelected
                  ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                  : 'border-neutral-200 bg-[#fafafa] text-neutral-800 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#0f0f0f] dark:text-neutral-200 dark:hover:border-neutral-700'
              }`}
            >
              <span
                className={`font-mono-tabular text-xs font-medium ${
                  isSelected
                    ? 'text-neutral-200 dark:text-neutral-700'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {idx === 0 ? 'Ahora' : formatHourLabel(hour.time)}
              </span>

              <WeatherIcon iconKey={wmo.iconKey} className="h-5 w-5" />

              <span className="font-mono-tabular text-sm font-semibold">
                {Math.round(hour.temperature)}°
              </span>

              <div
                className={`flex flex-col gap-0.5 text-[11px] font-mono-tabular ${
                  isSelected
                    ? 'text-neutral-300 dark:text-neutral-700'
                    : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                <span>{Math.round(hour.precipitationProbability)}% ll.</span>
                <span>{Math.round(hour.windSpeed)} km/h</span>
                <span>UV {hour.uvIndex.toFixed(0)}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
