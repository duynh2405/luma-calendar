/** Agenda / schedule: continuous list of upcoming days that have events. */
import { CalendarDays, X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { dayInfo } from '@/core/lunar/dayinfo';
import { eventDayRange } from '@/core/layout/layout';
import { addDays, type DayKey, maxDay } from '@/core/time/days';
import { instantToWall, todayKey } from '@/core/time/zone';
import { eventColor } from '@/data/store';
import { formatShortDate, lunarFullLabel, useLocale, useT } from '@/i18n';
import { EmptyState } from '@/ui/EmptyState';
import { Button, HoverPressable, Txt } from '@/ui/primitives';
import { TOUCH, useTheme } from '@/ui/theme';

import { type DisplayEvent, openInstance, requestDelete } from './actions';
import { eventTimeLabel, keyOf, useCalendarData, useDisplayEvents } from './shared';

const PAGE_DAYS = 60;

export function AgendaView({ cursor }: { cursor: DayKey }) {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const { calendars, settings, tz } = useCalendarData();
  const [span, setSpan] = useState(PAGE_DAYS);
  // Narrow screens: the date goes above its items, otherwise the titles have no room.
  const narrow = useWindowDimensions().width < 600;
  const events = useDisplayEvents(cursor, addDays(cursor, span - 1));
  const today = todayKey(tz);

  const groups = useMemo(() => {
    const end = addDays(cursor, span - 1);
    const byDay = new Map<DayKey, DisplayEvent[]>();
    for (const e of events) {
      const r = eventDayRange(e, tz);
      if (r.last < cursor || r.first > end) continue;
      for (let d = maxDay(r.first, cursor); d <= r.last && d <= end; d = addDays(d, 1)) {
        const list = byDay.get(d) ?? [];
        list.push(e);
        byDay.set(d, list);
      }
    }
    const sortKey = (e: DisplayEvent) => (e.allDay ? -1 : instantToWall(e.start, tz).minutes);
    return [...byDay.entries()]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([day, list]) => ({ day, list: list.sort((a, b) => sortKey(a) - sortKey(b)) }));
  }, [events, cursor, span, tz]);

  return (
    <ScrollView contentContainerStyle={{ padding: narrow ? 8 : 16, paddingBottom: narrow ? 96 : 16, gap: 4, maxWidth: 820, width: '100%', alignSelf: 'center' }}>
      {groups.length === 0 ? (
        <EmptyState icon={CalendarDays} title={T('noEvents')} hint={T('emptyAgendaHint')} />
      ) : null}
      {groups.map(({ day, list }) => {
        const info = dayInfo(day);
        return (
          <View key={day} style={[styles.group, { borderBottomColor: t.border }, narrow && styles.groupNarrow]}>
            <View style={[styles.dateCol, narrow && styles.dateColNarrow]}>
              <Txt weight="semibold" color={day === today ? 'accent' : 'text'}>
                {formatShortDate(locale, day)}
              </Txt>
              {settings.showLunar ? (
                <Txt size="xs" color="textFaint">
                  {lunarFullLabel(T, info.lunar)}
                </Txt>
              ) : null}
              {settings.showHolidays && info.holidays[0] ? (
                <Txt size="xs" color="holiday">
                  {info.holidays.map((h) => h.name[locale]).join(' · ')}
                </Txt>
              ) : null}
            </View>
            <View style={[{ gap: 2 }, !narrow && { flex: 1 }]}>
              {list.map((e) => (
                <View key={keyOf(e)} style={styles.line}>
                <HoverPressable
                  onPress={() => openInstance(e)}
                  style={({ hovered }: { hovered?: boolean }) => [styles.row, hovered && { backgroundColor: t.surfaceHover }]}
                  accessibilityRole="button"
                >
                  <View style={[styles.dot, { backgroundColor: eventColor(e, calendars) }]} />
                  <Txt size="sm" color="textMuted" tabular style={{ width: narrow ? 92 : 110 }}>
                    {e.task ? T('taskLabel') : e.allDay ? T('allDay') : eventTimeLabel(e, tz, settings.timeFormat)}
                  </Txt>
                  <View style={{ flex: 1 }}>
                    <Txt
                      weight="medium"
                      numberOfLines={1}
                      color={(e.task ? e.task.status === 'done' : e.doneAt) ? 'textFaint' : 'text'}
                      style={(e.task ? e.task.status === 'done' : e.doneAt) ? { textDecorationLine: 'line-through' } : undefined}
                    >
                      {e.title}
                    </Txt>
                    {e.location ? (
                      <Txt size="sm" color="textMuted" numberOfLines={1}>
                        {e.location}
                      </Txt>
                    ) : null}
                  </View>
                </HoverPressable>
                  <Pressable
                    onPress={() => requestDelete(e)}
                    accessibilityRole="button"
                    accessibilityLabel={T('delete')}
                    style={styles.rowXHit}
                  >
                    <View style={[styles.rowX, { borderColor: t.borderStrong }]}>
                      <X size={12} color={t.textMuted} strokeWidth={2.25} />
                    </View>
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
        );
      })}
      <View style={{ alignItems: 'center', paddingVertical: 16 }}>
        <Button label={`+${PAGE_DAYS} ${T('day').toLowerCase()}`} size="sm" onPress={() => setSpan((s) => s + PAGE_DAYS)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
  dateCol: { width: 200, gap: 2 },
  groupNarrow: { flexDirection: 'column', flexWrap: 'nowrap', gap: 6 },
  dateColNarrow: { width: 'auto', paddingHorizontal: 8 },
  line: { flexDirection: 'row', alignItems: 'center' },
  rowXHit: { width: TOUCH ? 44 : 28, height: TOUCH ? 44 : 28, alignItems: 'center', justifyContent: 'center' },
  rowX: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  row: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 6, minHeight: TOUCH ? 44 : undefined },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
