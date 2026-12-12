import { describe, expect, it } from 'vitest';

import { CITIES, conditionOf, forecastUrl, geocodeUrl, parseGeocode, parseForecast, pickWindow, rainLevel, uvLevel, windLevel, type WeatherDay } from './weather';

const sample = {
  current: { temperature_2m: 24.5, apparent_temperature: 27, relative_humidity_2m: 80, wind_speed_10m: 12, weather_code: 61 },
  daily: {
    time: ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'],
    weather_code: [0, 3, 61, 95, 2],
    temperature_2m_max: [25, 23, 22, 26, 27],
    temperature_2m_min: [18, 17, 16, 19, 20],
    precipitation_probability_max: [null, null, 80, 90, 10],
    precipitation_sum: [0, 0.2, 6, 14, 0],
    wind_speed_10m_max: [10, 12, 18, 45, 8],
    uv_index_max: [6, 4, 3, 7.5, 9],
    sunrise: ['2026-12-10T06:30', '2026-12-11T06:31', '2026-12-12T06:32', '2026-12-13T06:32', '2026-12-14T06:33'],
    sunset: ['2026-12-10T17:20', '2026-12-11T17:20', '2026-12-12T17:21', '2026-12-13T17:21', '2026-12-14T17:22'],
  },
};

describe('weather', () => {
  it('builds a request with only coordinates and no key', () => {
    const url = forecastUrl(CITIES[0]);
    expect(url.startsWith('https://api.open-meteo.com/v1/forecast?')).toBe(true);
    expect(url).toContain('past_days=2');
    expect(url).toContain('forecast_days=3');
    expect(url).toContain('latitude=21.09');
    expect(url).not.toMatch(/key|token|user/i);
  });
  it('maps WMO codes to conditions', () => {
    expect([0, 2, 3, 45, 53, 63, 81, 73, 95, 99].map(conditionOf)).toEqual(
      ['clear', 'partly', 'cloudy', 'fog', 'drizzle', 'rain', 'rain', 'snow', 'storm', 'storm'],
    );
  });
  it('parses days and the current reading, tolerating missing chance', () => {
    const f = parseForecast(sample, 1);
    expect(f.days).toHaveLength(5);
    expect(f.days[0]).toMatchObject({ day: '2026-12-10', rainChance: null, sunrise: '06:30', sunset: '17:20', uvMax: 6 });
    expect(f.days[2]).toMatchObject({ condition: 'rain', rainChance: 80, rainMm: 6 });
    expect(f.now).toMatchObject({ temp: 24.5, humidity: 80, condition: 'rain' });
  });
  it('rejects an answer without daily data', () => {
    expect(() => parseForecast({}, 1)).toThrow();
    expect(() => parseForecast(null, 1)).toThrow();
  });
  it('picks two days before and after today', () => {
    const f = parseForecast(sample, 1);
    expect(pickWindow(f, '2026-12-12').map((d) => d.day)).toEqual(['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']);
    expect(pickWindow(f, '2026-12-13').map((d) => d.day)).toEqual(['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14']);
  });
  it('rates rain from chance for coming days and from amount for past days', () => {
    const f = parseForecast(sample, 1);
    const [a, b, c, d, e] = f.days as WeatherDay[];
    expect(rainLevel(a, true)).toBe('none');
    expect(rainLevel(b, true)).toBe('none');
    expect(rainLevel(c, false)).toBe('likely');
    expect(rainLevel(d, false)).toBe('wet');
    expect(rainLevel(e, false)).toBe('none');
    expect(rainLevel({ ...c, rainChance: 50, rainMm: 1 }, false)).toBe('maybe');
    expect(rainLevel({ ...c, rainChance: null, rainMm: 12 }, true)).toBe('wet');
  });
  it('grades wind and UV', () => {
    expect([5, 25, 45].map(windLevel)).toEqual(['calm', 'breezy', 'strong']);
    expect([1, 4, 7, 9].map(uvLevel)).toEqual(['low', 'moderate', 'high', 'veryHigh']);
  });
  it('searches places by name and reads the answer', () => {
    const url = geocodeUrl('  Đà Lạt ', 'vi');
    expect(url).toContain('geocoding-api.open-meteo.com');
    expect(decodeURIComponent(url.replace(/\+/g, '%20'))).toContain('name=Đà Lạt');
    const out = parseGeocode({
      results: [
        { name: 'Paris', latitude: 48.8566, longitude: 2.3522, admin1: 'Île-de-France', country: 'France' },
        { name: 'Bad', latitude: 'x', longitude: 1 },
        { name: 'Far', latitude: 120, longitude: 1 },
        { name: 'Singapore', latitude: 1.2897, longitude: 103.85, admin1: 'Singapore', country: 'Singapore' },
      ],
    });
    expect(out.map((c) => c.vi)).toEqual(['Paris', 'Singapore']);
    expect(out[0]).toMatchObject({ id: 'geo:48.86,2.35', lat: 48.86, lon: 2.35, sub: 'Île-de-France, France' });
    expect(out[1].sub).toBeUndefined(); // region and country repeat the name
    expect(parseGeocode({})).toEqual([]);
    expect(parseGeocode(null)).toEqual([]);
  });
});
