/**
 * Weather: a 5-day window (2 days back, today, 2 days ahead) from Open-Meteo (free, no key, no account).
 * Pure helpers only: building the request, reading the answer, and describing it. No react-native imports.
 */
import { addDays, type DayKey } from '../time/days';

export interface City {
  id: string;
  vi: string;
  en: string;
  lat: number;
  lon: number;
  /** Region / country, for places found by search. */
  sub?: string;
}

/** Fixed list of places (no GPS, no permission): only these coordinates ever leave the device. */
export const CITIES: readonly City[] = [
  { id: 'dongtrieu', vi: 'Đông Triều', en: 'Dong Trieu', lat: 21.09, lon: 106.51 },
  { id: 'hanoi', vi: 'Hà Nội', en: 'Hanoi', lat: 21.03, lon: 105.85 },
  { id: 'halong', vi: 'Hạ Long', en: 'Ha Long', lat: 20.95, lon: 107.08 },
  { id: 'haiphong', vi: 'Hải Phòng', en: 'Hai Phong', lat: 20.86, lon: 106.68 },
  { id: 'vinh', vi: 'Vinh', en: 'Vinh', lat: 18.68, lon: 105.69 },
  { id: 'hue', vi: 'Huế', en: 'Hue', lat: 16.46, lon: 107.59 },
  { id: 'danang', vi: 'Đà Nẵng', en: 'Da Nang', lat: 16.05, lon: 108.2 },
  { id: 'nhatrang', vi: 'Nha Trang', en: 'Nha Trang', lat: 12.24, lon: 109.19 },
  { id: 'dalat', vi: 'Đà Lạt', en: 'Da Lat', lat: 11.94, lon: 108.44 },
  { id: 'hcm', vi: 'TP. Hồ Chí Minh', en: 'Ho Chi Minh City', lat: 10.78, lon: 106.7 },
  { id: 'cantho', vi: 'Cần Thơ', en: 'Can Tho', lat: 10.03, lon: 105.78 },
];
export const DEFAULT_CITY_ID = 'dongtrieu';

export function geocodeUrl(name: string, lang: 'vi' | 'en'): string {
  const q = new URLSearchParams({ name: name.trim().slice(0, 80), count: '8', language: lang, format: 'json' });
  return `https://geocoding-api.open-meteo.com/v1/search?${q.toString()}`;
}

/** Reads a geocoding answer into cities. Entries without a usable name or coordinates are dropped. */
export function parseGeocode(json: unknown): City[] {
  const list = (json as { results?: unknown[] } | null)?.results;
  if (!Array.isArray(list)) return [];
  return list.flatMap((r): City[] => {
    const x = r as Record<string, unknown>;
    if (typeof x.name !== 'string' || typeof x.latitude !== 'number' || typeof x.longitude !== 'number') return [];
    if (Math.abs(x.latitude) > 90 || Math.abs(x.longitude) > 180) return [];
    const sub = [x.admin1, x.country].filter((v): v is string => typeof v === 'string' && v !== x.name).join(', ');
    const lat = Math.round(x.latitude * 100) / 100;
    const lon = Math.round(x.longitude * 100) / 100;
    return [{ id: `geo:${lat},${lon}`, vi: x.name, en: x.name, lat, lon, sub: sub || undefined }];
  });
}

export type Condition = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

export interface WeatherDay {
  day: DayKey;
  code: number;
  condition: Condition;
  tempMax: number;
  tempMin: number;
  /** Chance of rain 0..100, null when the source has none (past days). */
  rainChance: number | null;
  /** Total rain, mm */
  rainMm: number;
  /** Max wind, km/h */
  windMax: number;
  uvMax: number | null;
  /** "HH:MM" local */
  sunrise: string | null;
  sunset: string | null;
}

export interface WeatherNow {
  temp: number;
  feelsLike: number;
  humidity: number;
  windKmh: number;
  code: number;
  condition: Condition;
}

export interface Forecast {
  fetchedAt: number;
  /** The days asked for, in order (past 2, today, next 2). */
  days: WeatherDay[];
  now: WeatherNow | null;
}

/** WMO weather interpretation codes → a coarse condition. */
export function conditionOf(code: number): Condition {
  if (code === 0) return 'clear';
  if (code === 1 || code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'cloudy';
}

export function forecastUrl(city: City): string {
  const q = new URLSearchParams({
    latitude: String(city.lat),
    longitude: String(city.lon),
    timezone: 'auto',
    past_days: '2',
    forecast_days: '3',
    wind_speed_unit: 'kmh',
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
    daily: [
      'weather_code', 'temperature_2m_max', 'temperature_2m_min', 'precipitation_probability_max',
      'precipitation_sum', 'wind_speed_10m_max', 'uv_index_max', 'sunrise', 'sunset',
    ].join(','),
  });
  return `https://api.open-meteo.com/v1/forecast?${q.toString()}`;
}

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const numOrNull = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const hhmm = (v: unknown): string | null => (typeof v === 'string' && v.length >= 16 ? v.slice(11, 16) : null);

/** Reads an Open-Meteo answer. Throws when the shape is not what we expect. */
export function parseForecast(json: unknown, fetchedAt: number): Forecast {
  const d = (json as { daily?: Record<string, unknown[]> } | null)?.daily;
  if (!d || !Array.isArray(d.time)) throw new Error('bad-weather-response');
  const days: WeatherDay[] = d.time.map((t, i) => {
    const code = num(d.weather_code?.[i], 3);
    return {
      day: String(t) as DayKey,
      code,
      condition: conditionOf(code),
      tempMax: num(d.temperature_2m_max?.[i]),
      tempMin: num(d.temperature_2m_min?.[i]),
      rainChance: numOrNull(d.precipitation_probability_max?.[i]),
      rainMm: num(d.precipitation_sum?.[i]),
      windMax: num(d.wind_speed_10m_max?.[i]),
      uvMax: numOrNull(d.uv_index_max?.[i]),
      sunrise: hhmm(d.sunrise?.[i]),
      sunset: hhmm(d.sunset?.[i]),
    };
  });
  const c = (json as { current?: Record<string, unknown> }).current;
  const now: WeatherNow | null = c
    ? {
        temp: num(c.temperature_2m),
        feelsLike: num(c.apparent_temperature, num(c.temperature_2m)),
        humidity: num(c.relative_humidity_2m),
        windKmh: num(c.wind_speed_10m),
        code: num(c.weather_code, 3),
        condition: conditionOf(num(c.weather_code, 3)),
      }
    : null;
  return { fetchedAt, days, now };
}

/** The 5 days to show: two before `today`, `today`, two after. Missing days are skipped. */
export function pickWindow(f: Forecast, today: DayKey): WeatherDay[] {
  const want = [-2, -1, 0, 1, 2].map((n) => addDays(today, n));
  return want.flatMap((k) => f.days.find((d) => d.day === k) ?? []);
}

export type RainLevel = 'none' | 'maybe' | 'likely' | 'wet';

/**
 * Will it rain? Past days use the measured amount; coming days use the chance first,
 * and the expected amount when the chance is missing.
 */
export function rainLevel(d: WeatherDay, isPast: boolean): RainLevel {
  if (isPast || d.rainChance === null) return d.rainMm >= 10 ? 'wet' : d.rainMm >= 0.5 ? 'likely' : 'none';
  if (d.rainChance >= 70 || d.rainMm >= 10) return d.rainMm >= 10 ? 'wet' : 'likely';
  if (d.rainChance >= 40) return 'maybe';
  return d.rainMm >= 0.5 && d.rainChance >= 20 ? 'maybe' : 'none';
}

export function windLevel(kmh: number): 'calm' | 'breezy' | 'strong' {
  return kmh >= 40 ? 'strong' : kmh >= 20 ? 'breezy' : 'calm';
}

export function uvLevel(uv: number): 'low' | 'moderate' | 'high' | 'veryHigh' {
  return uv >= 8 ? 'veryHigh' : uv >= 6 ? 'high' : uv >= 3 ? 'moderate' : 'low';
}

/** An old answer is still shown (offline), but a fresh one is fetched after this long. */
export const WEATHER_STALE_MS = 30 * 60_000;
