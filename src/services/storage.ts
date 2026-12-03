import type {
  CurrentWeather,
  DailyPoint,
  HourlyPoint,
  ResolvedWeatherView,
  ThemeMode,
  WeatherForecast,
  WeatherLocation,
} from '../types/weather';
import {buildLocationId, formatCityLocalClock} from '../utils/wmo';

const FAVORITES_KEY = 'tiempo_xiviot_favorites_v1';
const ACTIVE_LOCATION_KEY = 'tiempo_xiviot_active_location_v1';
const WEATHER_CACHE_KEY = 'tiempo_xiviot_weather_cache_v1';
const THEME_KEY = 'tiempo_xiviot_theme_v1';

export const DEFAULT_FAVORITES: WeatherLocation[] = [
  {
    id: buildLocationId(40.4165, -3.7026),
    name: 'Madrid',
    admin1: 'Comunidad de Madrid',
    country: 'España',
    latitude: 40.4165,
    longitude: -3.7026,
    isPrimary: true,
  },
  {
    id: buildLocationId(41.3888, 2.159),
    name: 'Barcelona',
    admin1: 'Cataluña',
    country: 'España',
    latitude: 41.3888,
    longitude: 2.159,
  },
  {
    id: buildLocationId(39.4697, -0.3774),
    name: 'Valencia',
    admin1: 'Comunidad Valenciana',
    country: 'España',
    latitude: 39.4697,
    longitude: -0.3774,
  },
];

export function loadFavorites(): WeatherLocation[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) {
      return DEFAULT_FAVORITES;
    }
    const parsed = JSON.parse(raw) as WeatherLocation[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_FAVORITES;
}

export function saveFavorites(favorites: WeatherLocation[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch {
    // Ignore quota errors
  }
}

export function loadActiveLocation(favorites: WeatherLocation[]): WeatherLocation {
  try {
    const raw = localStorage.getItem(ACTIVE_LOCATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeatherLocation;
      if (
        parsed &&
        typeof parsed.latitude === 'number' &&
        typeof parsed.longitude === 'number' &&
        parsed.name
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return favorites.find((f) => f.isPrimary) || favorites[0] || DEFAULT_FAVORITES[0];
}

export function saveActiveLocation(location: WeatherLocation): void {
  try {
    localStorage.setItem(ACTIVE_LOCATION_KEY, JSON.stringify(location));
  } catch {
    // Ignore quota errors
  }
}

export function loadWeatherCacheMap(): Record<string, WeatherForecast> {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw) as Record<string, WeatherForecast>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getCachedForecast(locationId: string): WeatherForecast | null {
  const map = loadWeatherCacheMap();
  return map[locationId] || null;
}

export function saveForecastToCache(forecast: WeatherForecast): void {
  try {
    const map = loadWeatherCacheMap();
    map[forecast.locationId] = forecast;

    const entries = Object.entries(map);
    if (entries.length > 20) {
      entries.sort((a, b) => b[1].fetchedAt - a[1].fetchedAt);
      const trimmed: Record<string, WeatherForecast> = {};
      for (const [k, v] of entries.slice(0, 20)) {
        trimmed[k] = v;
      }
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(trimmed));
      return;
    }

    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') {
      return stored;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore errors
  }
  return 'light';
}

export function saveThemeMode(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore errors
  }
}

function getCityWallClockIsoHour(utcOffsetSeconds: number): {
  hourIso: string;
  dateIso: string;
} {
  const localMs = Date.now() + utcOffsetSeconds * 1000;
  const iso = new Date(localMs).toISOString();
  return {
    hourIso: `${iso.slice(0, 13)}:00`,
    dateIso: iso.slice(0, 10),
  };
}

export function resolveWeatherForNow(
  forecast: WeatherForecast,
  isFromOfflineCache: boolean,
): ResolvedWeatherView {
  const {hourIso, dateIso} = getCityWallClockIsoHour(forecast.utcOffsetSeconds);

  let currentHourIdx = forecast.hourly.findIndex((point) => point.time === hourIso);
  if (currentHourIdx === -1) {
    // Find latest hourly entry not after current local hour, or fallback to 0
    for (let i = forecast.hourly.length - 1; i >= 0; i--) {
      if (forecast.hourly[i].time <= hourIso) {
        currentHourIdx = i;
        break;
      }
    }
    if (currentHourIdx === -1) {
      currentHourIdx = 0;
    }
  }

  const next24Hours: HourlyPoint[] = forecast.hourly.slice(
    currentHourIdx,
    currentHourIdx + 24,
  );

  const matchedHour: HourlyPoint | undefined = forecast.hourly[currentHourIdx];
  const staleThresholdMs = 35 * 60 * 1000;
  const shouldRecalculateCurrent =
    isFromOfflineCache || Date.now() - forecast.fetchedAt > staleThresholdMs;

  const effectiveCurrent: CurrentWeather =
    shouldRecalculateCurrent && matchedHour
      ? {
          time: matchedHour.time,
          temperature: matchedHour.temperature,
          apparentTemperature: matchedHour.apparentTemperature,
          weatherCode: matchedHour.weatherCode,
          windSpeed: matchedHour.windSpeed,
          windDirection: forecast.current.windDirection,
          uvIndex: matchedHour.uvIndex,
          relativeHumidity: forecast.current.relativeHumidity,
          isDay: matchedHour.isDay,
        }
      : forecast.current;

  let todayIdx = forecast.daily.findIndex((day) => day.date === dateIso);
  if (todayIdx === -1) {
    todayIdx = forecast.daily.findIndex((day) => day.date >= dateIso);
    if (todayIdx === -1) {
      todayIdx = 0;
    }
  }

  const remainingDays: DailyPoint[] = forecast.daily.slice(todayIdx);
  const todayDay = remainingDays[0] || forecast.daily[0];

  return {
    forecast,
    isFromOfflineCache,
    effectiveCurrent,
    next24Hours,
    remainingDays,
    todayMax: todayDay?.temperatureMax ?? effectiveCurrent.temperature,
    todayMin: todayDay?.temperatureMin ?? effectiveCurrent.temperature,
    currentPrecipitationProb: matchedHour?.precipitationProbability ?? 0,
    currentPrecipitationMm: matchedHour?.precipitation ?? 0,
    todaySunrise: todayDay?.sunrise ?? `${dateIso}T07:30`,
    todaySunset: todayDay?.sunset ?? `${dateIso}T19:30`,
    localTimeFormatted: formatCityLocalClock(forecast.utcOffsetSeconds),
  };
}
