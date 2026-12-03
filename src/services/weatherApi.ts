import type {
  DailyPoint,
  HourlyPoint,
  WeatherForecast,
  WeatherLocation,
} from '../types/weather';
import {buildLocationId} from '../utils/wmo';

const PROXY_BASE = (import.meta.env.VITE_WEATHER_PROXY_URL || '').trim().replace(/\/+$/, '');

interface OpenMeteoGeocodeItem {
  id?: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
}

interface OpenMeteoGeocodeResponse {
  results?: OpenMeteoGeocodeItem[];
}

interface OpenMeteoForecastResponse {
  timezone: string;
  timezone_abbreviation: string;
  utc_offset_seconds: number;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    uv_index: number;
    relative_humidity_2m: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    apparent_temperature: number[];
    precipitation_probability: number[];
    precipitation: number[];
    weather_code: number[];
    wind_speed_10m: number[];
    uv_index: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    wind_speed_10m_max: number[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
  };
}

function getGeocodeEndpoint(query: string): string {
  const params = new URLSearchParams({
    name: query,
    count: '10',
    language: 'es',
    format: 'json',
  });
  if (PROXY_BASE) {
    return `${PROXY_BASE}/geocode?${params.toString()}`;
  }
  return `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`;
}

function getForecastEndpoint(latitude: number, longitude: number): string {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    timezone: 'auto',
    forecast_days: '7',
    current:
      'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,uv_index,relative_humidity_2m,is_day',
    hourly:
      'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,uv_index',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,uv_index_max,sunrise,sunset',
  });
  if (PROXY_BASE) {
    return `${PROXY_BASE}/forecast?${params.toString()}`;
  }
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export async function searchCities(
  query: string,
  signal?: AbortSignal,
): Promise<WeatherLocation[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const response = await fetch(getGeocodeEndpoint(trimmed), {
    signal,
    headers: {Accept: 'application/json'},
  });

  if (!response.ok) {
    throw new Error('No se pudieron buscar localidades.');
  }

  const data = (await response.json()) as OpenMeteoGeocodeResponse;
  if (!Array.isArray(data.results)) {
    return [];
  }

  return data.results.map((item) => ({
    id: buildLocationId(item.latitude, item.longitude),
    name: item.name,
    admin1: item.admin1,
    country: item.country,
    latitude: item.latitude,
    longitude: item.longitude,
  }));
}

export async function fetchForecast(
  location: WeatherLocation,
  signal?: AbortSignal,
): Promise<WeatherForecast> {
  const response = await fetch(getForecastEndpoint(location.latitude, location.longitude), {
    signal,
    headers: {Accept: 'application/json'},
  });

  if (!response.ok) {
    throw new Error('No se pudo actualizar la previsión.');
  }

  const data = (await response.json()) as OpenMeteoForecastResponse;

  const daily: DailyPoint[] = data.daily.time.map((date, idx) => ({
    date,
    weatherCode: data.daily.weather_code[idx] ?? 0,
    temperatureMax: data.daily.temperature_2m_max[idx] ?? 0,
    temperatureMin: data.daily.temperature_2m_min[idx] ?? 0,
    precipitationProbabilityMax: data.daily.precipitation_probability_max[idx] ?? 0,
    windSpeedMax: data.daily.wind_speed_10m_max[idx] ?? 0,
    uvIndexMax: data.daily.uv_index_max[idx] ?? 0,
    sunrise: data.daily.sunrise[idx] ?? `${date}T07:30`,
    sunset: data.daily.sunset[idx] ?? `${date}T19:30`,
  }));

  const sunMap = new Map<string, {sunrise: string; sunset: string}>();
  for (const day of daily) {
    sunMap.set(day.date, {sunrise: day.sunrise, sunset: day.sunset});
  }

  const hourly: HourlyPoint[] = data.hourly.time.map((time, idx) => {
    const dateKey = time.slice(0, 10);
    const sunWindow = sunMap.get(dateKey);
    const isDay = sunWindow
      ? time >= sunWindow.sunrise && time < sunWindow.sunset
      : Number(time.slice(11, 13)) >= 7 && Number(time.slice(11, 13)) < 20;

    return {
      time,
      temperature: data.hourly.temperature_2m[idx] ?? 0,
      apparentTemperature: data.hourly.apparent_temperature[idx] ?? 0,
      precipitationProbability: data.hourly.precipitation_probability[idx] ?? 0,
      precipitation: data.hourly.precipitation[idx] ?? 0,
      weatherCode: data.hourly.weather_code[idx] ?? 0,
      windSpeed: data.hourly.wind_speed_10m[idx] ?? 0,
      uvIndex: data.hourly.uv_index[idx] ?? 0,
      isDay,
    };
  });

  return {
    locationId: location.id,
    timezone: data.timezone || 'Europe/Madrid',
    timezoneAbbreviation: data.timezone_abbreviation || 'CET',
    utcOffsetSeconds: data.utc_offset_seconds ?? 0,
    fetchedAt: Date.now(),
    current: {
      time: data.current.time,
      temperature: data.current.temperature_2m,
      apparentTemperature: data.current.apparent_temperature,
      weatherCode: data.current.weather_code,
      windSpeed: data.current.wind_speed_10m,
      windDirection: data.current.wind_direction_10m,
      uvIndex: data.current.uv_index,
      relativeHumidity: data.current.relative_humidity_2m,
      isDay: data.current.is_day === 1,
    },
    hourly,
    daily,
  };
}

interface BigDataCloudReverseResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<WeatherLocation> {
  const id = buildLocationId(latitude, longitude);
  try {
    const url = new URL('https://api.bigdatacloud.net/data/reverse-geocode-client');
    url.searchParams.set('latitude', latitude.toFixed(4));
    url.searchParams.set('longitude', longitude.toFixed(4));
    url.searchParams.set('localityLanguage', 'es');

    const response = await fetch(url.toString(), {
      headers: {Accept: 'application/json'},
    });
    if (response.ok) {
      const data = (await response.json()) as BigDataCloudReverseResponse;
      const cityName = (data.city || data.locality || '').trim();
      if (cityName) {
        return {
          id,
          name: cityName,
          admin1: data.principalSubdivision || undefined,
          country: data.countryName || undefined,
          latitude,
          longitude,
        };
      }
    }
  } catch {
    // Fallback to generic location label with real coordinates
  }

  return {
    id,
    name: 'Mi ubicación',
    admin1: `${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°`,
    country: 'GPS',
    latitude,
    longitude,
  };
}
