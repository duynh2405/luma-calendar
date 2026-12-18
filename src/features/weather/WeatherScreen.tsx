/**
 * Weather tab: five days in one list — the two days before today, today (highlighted, in the middle)
 * and the two days after — with rain, temperature, wind, UV and sun times.
 */
import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, type LucideIcon,
  RefreshCw, Search, Sun, Sunrise, Sunset, Umbrella, Wind,
} from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { parseDayKey, type DayKey } from '@/core/time/days';
import { instantToWall, todayKey } from '@/core/time/zone';
import {
  CITIES, type City, type Condition, pickWindow, rainLevel, type RainLevel, uvLevel, windLevel, type WeatherDay,
} from '@/core/weather/weather';
import { useData } from '@/data/store';
import { useWeather } from '@/data/weather';
import { type T, useLocale, useT, weekdayShort } from '@/i18n';
import type { StringKey } from '@/i18n/strings';
import { Button, elevation, Field, motion, Txt } from '@/ui/primitives';
import { radius, space, useTheme, withAlpha, TOUCH } from '@/ui/theme';

import { AppShell } from '../shell/AppShell';

const ICONS: Record<Condition, LucideIcon> = {
  clear: Sun, partly: CloudSun, cloudy: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: CloudSnow, storm: CloudLightning,
};
const COND_KEY: Record<Condition, StringKey> = {
  clear: 'wxClear', partly: 'wxPartly', cloudy: 'wxCloudy', fog: 'wxFog', drizzle: 'wxDrizzle', rain: 'wxRain', snow: 'wxSnow', storm: 'wxStorm',
};
const RAIN_KEY: Record<RainLevel, StringKey> = { none: 'wxRainNone', maybe: 'wxRainMaybe', likely: 'wxRainLikely', wet: 'wxRainWet' };
const WIND_KEY = { calm: 'wxCalm', breezy: 'wxBreezy', strong: 'wxStrong' } as const;
const UV_KEY = { low: 'wxUvLow', moderate: 'wxUvModerate', high: 'wxUvHigh', veryHigh: 'wxUvVeryHigh' } as const;

export function WeatherScreen() {
  return (
    <AppShell active="weather" onCreate={() => undefined}>
      <WeatherContent />
    </AppShell>
  );
}

function iconColor(c: Condition, t: ReturnType<typeof useTheme>): string {
  return c === 'clear' || c === 'partly' ? t.warning : c === 'rain' || c === 'drizzle' || c === 'storm' ? t.accent : t.textMuted;
}

const deg = (n: number) => `${Math.round(n)}°`;
const dm = (day: DayKey) => {
  const { m, d } = parseDayKey(day);
  return `${d}/${m}`;
};

function WeatherContent() {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const tz = useData((s) => s.settings.timeZone);
  const { cityId, customs, forecast, loading, error, setCity, pickFound, search, refresh, hydrate } = useWeather();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<City[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  // Search as you type: wait a moment after the last key, and ignore answers that arrive out of date.
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const seq = useRef(0);
  const runSearch = async (q: string) => {
    const id = ++seq.current;
    setSearching(true);
    setSearchFailed(false);
    try {
      const out = await search(q, locale === 'vi' ? 'vi' : 'en');
      if (id === seq.current) setFound(out);
    } catch {
      if (id === seq.current) {
        setFound(null);
        setSearchFailed(true);
      }
    } finally {
      if (id === seq.current) setSearching(false);
    }
  };
  const onType = (v: string) => {
    setQuery(v);
    clearTimeout(timer.current);
    if (v.trim().length < 2) {
      seq.current++;
      setFound(null);
      setSearching(false);
      setSearchFailed(false);
      return;
    }
    timer.current = setTimeout(() => void runSearch(v), 350);
  };
  const doSearch = () => {
    clearTimeout(timer.current);
    if (query.trim().length >= 2) void runSearch(query);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const today = todayKey(tz);

  useEffect(() => {
    void hydrate().then(() => refresh());
  }, [hydrate, refresh]);

  const days = useMemo(() => (forecast ? pickWindow(forecast, today) : []), [forecast, today]);
  const todayData = days.find((d) => d.day === today);
  const updated = forecast ? fmtTime(forecast.fetchedAt, tz) : null;

  return (
    <ScrollView contentContainerStyle={{ padding: space.xl, paddingBottom: 112, gap: space.lg, maxWidth: 760, width: '100%', alignSelf: 'center' }}>
      <View style={styles.head}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size="xl" weight="semibold">{T('wxTitle')}</Txt>
          {updated ? <Txt size="sm" color="textMuted">{T('wxUpdated', { time: updated })}</Txt> : null}
        </View>
        <Button size="sm" icon={RefreshCw} label={T('wxRefresh')} disabled={loading} onPress={() => void refresh(true)} />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={T('wxCity')}>
        {[...customs, ...CITIES].map((c) => {
          const on = c.id === cityId;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => setCity(c.id)}
              style={[styles.chip, motion(), { borderColor: on ? t.accent : t.border, backgroundColor: on ? t.accentSoft : 'transparent' }]}
            >
              <Txt size="sm" weight={on ? 'semibold' : 'regular'} color={on ? 'accent' : 'textMuted'}>{locale === 'vi' ? c.vi : c.en}</Txt>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.searchRow}>
        <View style={{ flex: 1 }}>
          <Field
            placeholder={T('wxSearch')}
            value={query}
            onChangeText={onType}
            onSubmitEditing={doSearch}
            returnKeyType="search"
            maxLength={80}
          />
        </View>
        <Button icon={Search} label={T('wxSearchGo')} disabled={searching || query.trim().length < 2} onPress={doSearch} />
      </View>
      {searchFailed ? <Txt size="sm" color="danger">{T('wxSearchFail')}</Txt> : null}
      {found && found.length === 0 ? <Txt size="sm" color="textMuted">{T('wxNoResult')}</Txt> : null}
      {found && found.length > 0 ? (
        <View style={[styles.results, { borderColor: t.border, backgroundColor: t.surface }]}>
          {found.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="button"
              onPress={() => { pickFound(c); seq.current++; clearTimeout(timer.current); setFound(null); setQuery(''); }}
              style={({ pressed }) => [styles.result, { borderBottomColor: t.border }, pressed && { backgroundColor: t.accentSoft }]}
            >
              <Txt weight="medium">{c.vi}</Txt>
              {c.sub ? <Txt size="sm" color="textMuted">{c.sub}</Txt> : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      {error && forecast ? <Notice text={T('wxOffline')} /> : null}

      {!forecast ? (
        <View style={[styles.empty, { borderColor: t.border }]}>
          <Txt color="textMuted">{loading ? T('wxLoading') : error ? T('wxNoData') : T('wxLoading')}</Txt>
        </View>
      ) : (
        <>
          {todayData ? <TodayCard day={todayData} now={forecast.now} T={T} /> : null}
          <View style={{ gap: 10 }}>
            {days.map((d) => (
              <DayRow key={d.day} d={d} today={today} T={T} />
            ))}
          </View>
        </>
      )}

      <Txt size="xs" color="textFaint">{T('wxSource')}</Txt>
    </ScrollView>
  );
}

function fmtTime(ms: number, tz: string): string {
  const { minutes } = instantToWall(new Date(ms).toISOString(), tz);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

function Notice({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: t.warningSoft, borderColor: t.warning }]}>
      <Txt size="sm" color="warning">{text}</Txt>
    </View>
  );
}

function tipFor(level: RainLevel, uv: number | null, T: T): string {
  const rain = level === 'wet' ? T('wxTipWet') : level === 'likely' ? T('wxTipUmbrella') : level === 'maybe' ? T('wxTipMaybe') : T('wxTipDry');
  return uv !== null && uv >= 8 && level === 'none' ? `${rain} ${T('wxTipUv')}` : rain;
}

function TodayCard({ day, now, T }: { day: WeatherDay; now: import('@/core/weather/weather').WeatherNow | null; T: T }) {
  const t = useTheme();
  const level = rainLevel(day, false);
  const Icon = ICONS[now?.condition ?? day.condition];
  const wet = level === 'likely' || level === 'wet';
  return (
    <View style={[styles.today, elevation(t, 'sm'), { backgroundColor: wet ? withAlpha(t.accent, 0.1) : t.surface, borderColor: wet ? t.accent : t.border }]}>
      <View style={styles.todayTop}>
        <Icon size={48} color={iconColor(now?.condition ?? day.condition, t)} strokeWidth={1.5} />
        <View style={{ flex: 1 }}>
          <Txt size="xxl" weight="semibold" tabular>{deg(now?.temp ?? day.tempMax)}</Txt>
          <Txt color="textMuted">{T(COND_KEY[now?.condition ?? day.condition])}{now ? ` · ${T('wxFeels', { n: Math.round(now.feelsLike) })}` : ''}</Txt>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt weight="semibold" tabular>{deg(day.tempMax)} / {deg(day.tempMin)}</Txt>
          <Txt size="sm" color="textMuted">{T('wxNow')}</Txt>
        </View>
      </View>
      <View style={[styles.tip, { backgroundColor: wet ? t.accent : t.surfaceAlt }]}>
        <Umbrella size={16} color={wet ? t.accentText : t.textMuted} strokeWidth={1.75} />
        <Txt size="sm" weight="medium" style={{ flex: 1 }} color={wet ? 'accentText' : 'text'}>{tipFor(level, day.uvMax, T)}</Txt>
      </View>
      <View style={styles.facts}>
        <Fact icon={Droplets} label={T(RAIN_KEY[level])}
          value={day.rainChance !== null ? `${Math.round(day.rainChance)}% · ${fmtMm(day.rainMm)}` : fmtMm(day.rainMm)} />
        <Fact icon={Wind} label={T('wxWind')} value={`${Math.round(now?.windKmh ?? day.windMax)} km/h · ${T(WIND_KEY[windLevel(day.windMax)])}`} />
        {now ? <Fact icon={Droplets} label={T('wxHumidity')} value={`${Math.round(now.humidity)}%`} /> : null}
        {day.uvMax !== null ? <Fact icon={Sun} label={T('wxUv')} value={`${Math.round(day.uvMax)} · ${T(UV_KEY[uvLevel(day.uvMax)])}`} /> : null}
        {day.sunrise ? <Fact icon={Sunrise} label={T('wxSunrise')} value={day.sunrise} /> : null}
        {day.sunset ? <Fact icon={Sunset} label={T('wxSunset')} value={day.sunset} /> : null}
      </View>
    </View>
  );
}

const fmtMm = (mm: number) => `${mm >= 10 ? Math.round(mm) : Math.round(mm * 10) / 10} mm`;

function Fact({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={styles.fact}>
      <Icon size={16} color={t.textMuted} strokeWidth={1.75} />
      <View style={{ flex: 1 }}>
        <Txt size="xs" color="textMuted">{label}</Txt>
        <Txt size="sm" weight="medium" tabular>{value}</Txt>
      </View>
    </View>
  );
}

function DayRow({ d, today, T }: { d: WeatherDay; today: DayKey; T: T }) {
  const t = useTheme();
  const locale = useLocale();
  const isToday = d.day === today;
  const isPast = d.day < today;
  const level = rainLevel(d, isPast);
  const Icon = ICONS[d.condition];
  const wet = level === 'likely' || level === 'wet';
  const tag = isToday ? T('wxTodayTag') : isPast ? T('wxPast') : T('wxNext');
  return (
    <View
      accessible
      accessibilityLabel={`${weekdayShort(locale, d.day)} ${dm(d.day)}, ${T(COND_KEY[d.condition])}, ${deg(d.tempMax)} / ${deg(d.tempMin)}, ${T(RAIN_KEY[level])}`}
      style={[
        styles.row,
        { borderColor: isToday ? t.accent : t.border, backgroundColor: isToday ? t.accentSoft : t.surface, opacity: isPast ? 0.85 : 1 },
      ]}
    >
      <View style={{ width: 62 }}>
        <Txt weight="semibold">{weekdayShort(locale, d.day)}</Txt>
        <Txt size="xs" color="textMuted" tabular>{dm(d.day)}</Txt>
        <Txt size="xs" color={isToday ? 'accent' : 'textFaint'} weight={isToday ? 'semibold' : 'regular'}>{tag}</Txt>
      </View>
      <Icon size={30} color={iconColor(d.condition, t)} strokeWidth={1.5} />
      <View style={{ flex: 1, gap: 2 }}>
        <Txt weight="medium" numberOfLines={1}>{T(COND_KEY[d.condition])}</Txt>
        <View style={styles.rainLine}>
          <Umbrella size={13} color={wet ? t.accent : t.textMuted} strokeWidth={1.75} />
          <Txt size="sm" color={wet ? 'accent' : 'textMuted'} weight={wet ? 'semibold' : 'regular'} numberOfLines={1}>
            {T(RAIN_KEY[level])}
            {!isPast && d.rainChance !== null ? ` · ${Math.round(d.rainChance)}%` : ''}
            {level !== 'none' && d.rainMm >= 0.1 ? ` · ${fmtMm(d.rainMm)}` : ''}
          </Txt>
        </View>
        <Txt size="xs" color="textMuted" numberOfLines={1}>
          {T('wxWind')} {Math.round(d.windMax)} km/h{d.uvMax !== null ? ` · UV ${Math.round(d.uvMax)}` : ''}
        </Txt>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Txt weight="semibold" tabular>{deg(d.tempMax)}</Txt>
        <Txt size="sm" color="textMuted" tabular>{deg(d.tempMin)}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, minHeight: TOUCH ? 40 : undefined, justifyContent: 'center' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  results: { borderWidth: 1, borderRadius: radius.md, overflow: 'hidden' },
  result: { paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.lg, padding: space.xl, alignItems: 'center' },
  notice: { borderWidth: 1, borderRadius: radius.md, padding: 10 },
  today: { borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.md },
  todayTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 10 },
  fact: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: radius.lg, padding: 12 },
  rainLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
});
