export interface WeatherLocation {
  id: string;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
  isPrimary?: boolean;
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  windSpeed: number;
  windDirection: number;
  uvIndex: number;
  relativeHumidity: number;
  isDay: boolean;
}

export interface HourlyPoint {
  time: string;
  temperature: number;
  apparentTemperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  uvIndex: number;
  isDay: boolean;
}

export interface DailyPoint {
  date: string;
  weatherCode: number;
  temperatureMax: number;
  temperatureMin: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  uvIndexMax: number;
  sunrise: string;
  sunset: string;
}

export interface WeatherForecast {
  locationId: string;
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  fetchedAt: number;
  current: CurrentWeather;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
}

export interface ResolvedWeatherView {
  forecast: WeatherForecast;
  isFromOfflineCache: boolean;
  effectiveCurrent: CurrentWeather;
  next24Hours: HourlyPoint[];
  remainingDays: DailyPoint[];
  todayMax: number;
  todayMin: number;
  currentPrecipitationProb: number;
  currentPrecipitationMm: number;
  todaySunrise: string;
  todaySunset: string;
  localTimeFormatted: string;
}

export type AppTab = 'today' | 'week' | 'cities';
export type ThemeMode = 'light' | 'dark';
