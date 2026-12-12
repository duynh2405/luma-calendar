/**
 * Weather state: the chosen city and the last answer (kept so the tab works offline).
 * The only thing sent to the network is the city's coordinates, to Open-Meteo (see public/privacy.html).
 */
import { create } from 'zustand';

import { CITIES, DEFAULT_CITY_ID, type Forecast, forecastUrl, parseForecast, WEATHER_STALE_MS } from '@/core/weather/weather';

import { recordStorage } from './storage';

const KEY_PREFS = 'weather:prefs';
const KEY_CACHE = 'weather:cache';

interface Cache {
  cityId: string;
  forecast: Forecast;
}

interface WeatherState {
  cityId: string;
  forecast: Forecast | null;
  loading: boolean;
  error: boolean;
  hydrated: boolean;
  hydrate(): Promise<void>;
  setCity(id: string): void;
  refresh(force?: boolean): Promise<void>;
}

let inflight: Promise<void> | undefined;

export const useWeather = create<WeatherState>((set, get) => ({
  cityId: DEFAULT_CITY_ID,
  forecast: null,
  loading: false,
  error: false,
  hydrated: false,

  async hydrate() {
    if (get().hydrated) return;
    set({ hydrated: true });
    try {
      const raw = await recordStorage.loadAll();
      const prefs = raw[KEY_PREFS] as { cityId?: string } | undefined;
      const cache = raw[KEY_CACHE] as Cache | undefined;
      const cityId = prefs?.cityId && CITIES.some((c) => c.id === prefs.cityId) ? prefs.cityId : DEFAULT_CITY_ID;
      set({ cityId, forecast: cache && cache.cityId === cityId ? cache.forecast : null });
    } catch {
      /* the defaults are fine */
    }
  },

  setCity(id) {
    if (id === get().cityId || !CITIES.some((c) => c.id === id)) return;
    set({ cityId: id, forecast: null, error: false });
    void recordStorage.putMany([[KEY_PREFS, { cityId: id }]]).catch(() => undefined);
    void get().refresh(true);
  },

  async refresh(force = false) {
    const { cityId, forecast } = get();
    if (!force && forecast && Date.now() - forecast.fetchedAt < WEATHER_STALE_MS) return;
    if (inflight) return inflight;
    const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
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
