export type WeatherIconKey =
  | 'sun'
  | 'moon'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm'
  | 'wind';

export interface WmoDescription {
  label: string;
  iconKey: WeatherIconKey;
}

export function describeWmoCode(code: number, isDay = true): WmoDescription {
  switch (code) {
    case 0:
      return {
        label: isDay ? 'Despejado' : 'Noche despejada',
        iconKey: isDay ? 'sun' : 'moon',
      };
    case 1:
      return {
        label: isDay ? 'Mayormente despejado' : 'Noche poco nubosa',
        iconKey: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
      };
    case 2:
      return {
        label: 'Parcialmente nublado',
        iconKey: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
      };
    case 3:
      return {label: 'Cubierto', iconKey: 'cloudy'};
    case 45:
    case 48:
      return {label: 'Niebla', iconKey: 'fog'};
    case 51:
      return {label: 'Llovizna débil', iconKey: 'drizzle'};
    case 53:
      return {label: 'Llovizna moderada', iconKey: 'drizzle'};
    case 55:
      return {label: 'Llovizna intensa', iconKey: 'drizzle'};
    case 56:
    case 57:
      return {label: 'Llovizna helada', iconKey: 'drizzle'};
    case 61:
      return {label: 'Lluvia débil', iconKey: 'rain'};
    case 63:
      return {label: 'Lluvia moderada', iconKey: 'rain'};
    case 65:
      return {label: 'Lluvia fuerte', iconKey: 'rain'};
    case 66:
    case 67:
      return {label: 'Lluvia helada', iconKey: 'rain'};
    case 71:
      return {label: 'Nieve débil', iconKey: 'snow'};
    case 73:
      return {label: 'Nieve moderada', iconKey: 'snow'};
    case 75:
      return {label: 'Nieve intensa', iconKey: 'snow'};
    case 77:
      return {label: 'Granizo fino', iconKey: 'snow'};
    case 80:
      return {label: 'Chubascos débiles', iconKey: 'rain'};
    case 81:
      return {label: 'Chubascos moderados', iconKey: 'rain'};
    case 82:
      return {label: 'Chubascos fuertes', iconKey: 'rain'};
    case 85:
    case 86:
      return {label: 'Chubascos de nieve', iconKey: 'snow'};
    case 95:
      return {label: 'Tormenta', iconKey: 'storm'};
    case 96:
    case 99:
      return {label: 'Tormenta con granizo', iconKey: 'storm'};
    default:
      return {
        label: 'Condición variable',
        iconKey: isDay ? 'partly-cloudy-day' : 'partly-cloudy-night',
      };
  }
}

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'] as const;

export function degreesToCardinal(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 45) % 8;
  return CARDINALS[index];
}

export interface UvLevelInfo {
  label: 'Bajo' | 'Moderado' | 'Alto' | 'Muy alto' | 'Extremo';
  barColor: string;
  textColor: string;
  percent: number;
}

export function getUvLevelInfo(uv: number): UvLevelInfo {
  const clamped = Math.max(0, uv);
  const percent = Math.min(100, Math.round((clamped / 11) * 100));

  if (clamped < 3) {
    return {
      label: 'Bajo',
      barColor: 'bg-emerald-500 dark:bg-emerald-400',
      textColor: 'text-emerald-700 dark:text-emerald-300',
      percent: Math.max(10, percent),
    };
  }
  if (clamped < 6) {
    return {
      label: 'Moderado',
      barColor: 'bg-amber-500 dark:bg-amber-400',
      textColor: 'text-amber-700 dark:text-amber-300',
      percent,
    };
  }
  if (clamped < 8) {
    return {
      label: 'Alto',
      barColor: 'bg-orange-500 dark:bg-orange-400',
      textColor: 'text-orange-700 dark:text-orange-300',
      percent,
    };
  }
  if (clamped < 11) {
    return {
      label: 'Muy alto',
      barColor: 'bg-rose-500 dark:bg-rose-400',
      textColor: 'text-rose-700 dark:text-rose-300',
      percent,
    };
  }
  return {
    label: 'Extremo',
    barColor: 'bg-purple-600 dark:bg-purple-400',
    textColor: 'text-purple-700 dark:text-purple-300',
    percent: 100,
  };
}

export function formatHourLabel(isoLocalString: string): string {
  const timePart = isoLocalString.split('T')[1];
  if (!timePart) {
    return '--:--';
  }
  return timePart.slice(0, 5);
}

const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatDayLabel(isoDate: string, index: number): {primary: string; secondary: string} {
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (!year || !month || !day) {
    return {primary: isoDate, secondary: ''};
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const weekday = WEEKDAYS_SHORT[utcDate.getUTCDay()];
  const monthName = MONTHS_SHORT[month - 1] || '';
  const dateText = `${day} ${monthName}`;

  if (index === 0) {
    return {primary: 'Hoy', secondary: dateText};
  }
  if (index === 1) {
    return {primary: 'Mañana', secondary: dateText};
  }
  return {primary: `${weekday} ${day}`, secondary: monthName};
}

export function formatRelativeAge(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) {
    return 'ahora mismo';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `hace ${diffMin} min`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `hace ${diffHours} h`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `hace ${diffDays} d`;
}

export function formatCityLocalClock(utcOffsetSeconds: number): string {
  const localMs = Date.now() + utcOffsetSeconds * 1000;
  const d = new Date(localMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function buildLocationId(latitude: number, longitude: number): string {
  return `loc_${latitude.toFixed(3)}_${longitude.toFixed(3)}`;
}
