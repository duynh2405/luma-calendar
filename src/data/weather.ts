/**
 * Weather state: the chosen city and the last answer (kept so the tab works offline).
 * The only thing sent to the network is the city's coordinates, to Open-Meteo (see public/privacy.html).
 */
import { create } from 'zustand';

import { type City, CITIES, DEFAULT_CITY_ID, type Forecast, forecastUrl, geocodeUrl, parseForecast, parseGeocode, WEATHER_STALE_MS } from '@/core/weather/weather';

import { recordStorage } from './storage';

const KEY_PREFS = 'weather:prefs';
const KEY_CACHE = 'weather:cache';

interface Cache {
  cityId: string;
  forecast: Forecast;
}

const MAX_CUSTOM = 5;

interface WeatherState {
  cityId: string;
  /** Places found by search, newest first (kept on the device). */
  customs: City[];
  forecast: Forecast | null;
  loading: boolean;
  error: boolean;
  hydrated: boolean;
  hydrate(): Promise<void>;
  setCity(id: string): void;
  /** Adds a searched place to the list and selects it. */
  pickFound(city: City): void;
  search(name: string, lang: 'vi' | 'en'): Promise<City[]>;
  refresh(force?: boolean): Promise<void>;
}

let inflight: Promise<void> | undefined;

export const useWeather = create<WeatherState>((set, get) => ({
  cityId: DEFAULT_CITY_ID,
  customs: [],
  forecast: null,
  loading: false,
  error: false,
  hydrated: false,

  async hydrate() {
    if (get().hydrated) return;
    set({ hydrated: true });
    try {
      const raw = await recordStorage.loadAll();
      const prefs = raw[KEY_PREFS] as { cityId?: string; customs?: City[] } | undefined;
      const cache = raw[KEY_CACHE] as Cache | undefined;
      const customs = (prefs?.customs ?? []).filter((c) => typeof c?.id === 'string' && typeof c.lat === 'number' && typeof c.lon === 'number').slice(0, MAX_CUSTOM);
      const known = (id: string) => CITIES.some((c) => c.id === id) || customs.some((c) => c.id === id);
      const cityId = prefs?.cityId && known(prefs.cityId) ? prefs.cityId : DEFAULT_CITY_ID;
      set({ cityId, customs, forecast: cache && cache.cityId === cityId ? cache.forecast : null });
    } catch {
      /* the defaults are fine */
    }
  },

  setCity(id) {
    const { cityId, customs } = get();
    if (id === cityId || !(CITIES.some((c) => c.id === id) || customs.some((c) => c.id === id))) return;
    set({ cityId: id, forecast: null, error: false });
    void recordStorage.putMany([[KEY_PREFS, { cityId: id, customs }]]).catch(() => undefined);
    void get().refresh(true);
  },

  pickFound(city) {
    if (!CITIES.some((c) => c.id === city.id)) {
      const customs = [city, ...get().customs.filter((c) => c.id !== city.id)].slice(0, MAX_CUSTOM);
      set({ customs });
    }
    // Force the switch even if it is already the current id (customs may just have been updated).
    const { customs } = get();
    set({ cityId: city.id, forecast: null, error: false });
    void recordStorage.putMany([[KEY_PREFS, { cityId: city.id, customs }]]).catch(() => undefined);
    void get().refresh(true);
  },

  async search(name, lang) {
    const q = name.trim();
    if (q.length < 2) return [];
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12_000);
    try {
      const res = await fetch(geocodeUrl(q, lang), { signal: ctl.signal });
      if (!res.ok) throw new Error(`geocode-http-${res.status}`);
      return parseGeocode(await res.json());
    } finally {
      clearTimeout(timer);
    }
  },

  async refresh(force = false) {
    const { cityId, forecast } = get();
    if (!force && forecast && Date.now() - forecast.fetchedAt < WEATHER_STALE_MS) return;
    if (inflight) return inflight;
    const city = CITIES.find((c) => c.id === cityId) ?? get().customs.find((c) => c.id === cityId) ?? CITIES[0];
    set({ loading: true, error: false });
    inflight = (async () => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 12_000);
      try {
        const res = await fetch(forecastUrl(city), { signal: ctl.signal });
        if (!res.ok) throw new Error(`weather-http-${res.status}`);
        const next = parseForecast(await res.json(), Date.now());
        if (get().cityId === city.id) {
          set({ forecast: next, error: false });
          void recordStorage.putMany([[KEY_CACHE, { cityId: city.id, forecast: next } satisfies Cache]]).catch(() => undefined);
        }
      } catch {
        // Keep showing the last answer, if any.
        set({ error: true });
      } finally {
        clearTimeout(timer);
        set({ loading: false });
        inflight = undefined;
      }
    })();
    return inflight;
  },
}));
