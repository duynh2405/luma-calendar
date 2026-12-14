/**
 * Timeline: calendars down the side, days across. Events and tasks are bars; tasks show progress
 * and a deadline mark. Mouse: drag a bar to move it, its right edge to change the end. Tap: open / create.
 */
import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, type PointerEvent as RNPointerEvent, ScrollView, StyleSheet, View } from 'react-native';

import { isSpanning } from '@/core/layout/layout';
import { dragTask, layoutTimeline, progressMap, taskSpan, type TimelineZoom } from '@/core/layout/timeline';
import { shiftEvent } from '@/core/model/draft';
import type { CalendarEvent } from '@/core/model/types';
import { expandEvents } from '@/core/recurrence/expand';
import { addDays, addMonths, type DayKey, diffDays, isWeekend, parseDayKey, rangeDays, startOfMonth, startOfWeek } from '@/core/time/days';
import { todayKey } from '@/core/time/zone';
import { activeCalendars, eventColor, useData } from '@/data/store';
import { formatMonthYear, useLocale, useT, weekdayShort } from '@/i18n';
import { Txt } from '@/ui/primitives';
import { radius, TOUCH, useTheme, withAlpha } from '@/ui/theme';

import { useLayout } from '../shell/layout';
import { changeInstanceTime, type DisplayEvent, openInstance, safely } from './actions';
import { eventTimeLabel, keyOf, newDraft, openCreate, taskAsDisplay, useCalendarData, webProps } from './shared';
import { useUi } from './ui-store';
import { pointFrom, usePointerDrag } from './use-pointer-drag';

const BAR_H = TOUCH ? 34 : 24;
const PAD = 6;
const HEADER_H = 44;
/** Room for a title; a shorter bar writes it past its end. */
const LABEL_W = 132;
/** Only what is near the screen is drawn; the window moves in steps of this many pixels. */
const TILE = 320;
const MIN_DAY_W: Record<TimelineZoom, number> = { 14: 48, 31: 30, 92: 11 };

function timelineDays(cursor: DayKey, zoom: TimelineZoom, weekStart: number): DayKey[] {
  if (zoom === 14) return rangeDays(startOfWeek(cursor, weekStart), 14);
  const first = startOfMonth(cursor);
  return rangeDays(first, diffDays(addMonths(first, zoom === 92 ? 3 : 1), first));
}

/** Longer or shorter by whole days; null when the event would end before it starts. */
function resized(e: CalendarEvent, days: number): Pick<CalendarEvent, 'start' | 'end'> | null {
  const end = e.allDay ? addDays(e.end, days) : new Date(Date.parse(e.end) + days * 86_400_000).toISOString();
  return end > e.start ? { start: e.start, end } : null;
}

type Drag = { event: DisplayEvent; mode: 'move' | 'resize' };

export function TimelineView({ cursor }: { cursor: DayKey }) {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const { isTablet } = useLayout();
  const zoom = useUi((s) => s.zoom);
  const { calendars, events, tasks, settings, tz } = useCalendarData();
  const allTasks = useData((s) => s.tasks);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [tile, setTile] = useState({ x: 0, y: 0 });
  const scrolledTo = (axis: 'x' | 'y', offset: number) => {
    const n = Math.floor(offset / TILE);
    setTile((v) => (v[axis] === n ? v : { ...v, [axis]: n }));
  };
  const [preview, setPreview] = useState<(Drag & { days: number }) | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const days = useMemo(() => timelineDays(cursor, zoom, settings.weekStart), [cursor, zoom, settings.weekStart]);
  const today = todayKey(tz);
  const labelW = isTablet ? 150 : 84;
  const dayW = Math.max(MIN_DAY_W[zoom], (width - labelW) / days.length);

  const items = useMemo(() => {
    const list: DisplayEvent[] = expandEvents(events, days[0], days[days.length - 1], tz);
    for (const task of tasks) {
      const span = taskSpan(task);
      if (span && !task.parentId && task.status !== 'cancelled') list.push({ ...taskAsDisplay(task, calendars), ...span } as DisplayEvent);
    }
    return list;
  }, [events, tasks, calendars, days, tz]);

  const shown = useMemo(() => {
    if (!preview) return items;
    const e = preview.event;
    const next = preview.mode === 'move' ? shiftEvent(e, tz, preview.days * 1440) : resized(e, preview.days);
    return next ? items.map((x) => (keyOf(x) === keyOf(e) ? ({ ...x, ...next } as DisplayEvent) : x)) : items;
  }, [items, preview, tz]);

  const labelCols = Math.ceil(LABEL_W / dayW);
  const groups = useMemo(
    () => layoutTimeline(shown, activeCalendars(calendars).filter((c) => c.visible), days, tz, labelCols),
    [shown, calendars, days, tz, labelCols],
  );
  const progress = useMemo(() => progressMap(Object.values(allTasks).filter((x) => !x.deletedAt)), [allTasks]);

  // Start at today (or the chosen day) when the days do not fit the screen.
  const measured = width > 0;
  useEffect(() => {
    if (!measured) return;
    const target = today >= days[0] && today <= days[days.length - 1] ? today : cursor;
    const x = Math.max(0, diffDays(target, days[0]) - 1) * dayW;
    const id = setTimeout(() => scrollRef.current?.scrollTo({ x, animated: false }), 0);
    return () => clearTimeout(id);
    // Only when the visible range changes, so it never jumps while scrolling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, measured]);

  const begin = usePointerDrag<Drag>({
    onMove: (pt, start, d) => setPreview({ ...d, days: Math.round((pt.x - start.x) / dayW) }),
    onCancel: () => setPreview(null),
    onEnd(pt, start, d, moved) {
      setPreview(null);
      if (!moved) {
        openInstance(d.event);
        return;
      }
      const n = Math.round((pt.x - start.x) / dayW);
      if (!n) return;
      const task = d.event.task;
      if (task) {
        const patch = dragTask(task, d.mode, n);
        if (patch) safely(() => useData.getState().updateTask(task.id, patch, 'task-moved'), 'task-moved');
        return;
      }
      const patch = d.mode === 'move' ? shiftEvent(d.event, tz, n * 1440) : resized(d.event, n);
      if (patch) changeInstanceTime(d.event, patch, d.mode === 'move' ? 'event-moved' : 'event-resized');
    },
  });

  const rowHeight = (lanes: number) => Math.max(1, lanes) * BAR_H + PAD * 2;
  const isWeb = Platform.OS === 'web';

  // The part to draw: the screen plus one step on every side.
  const firstCol = Math.max(0, Math.floor(((tile.x - 1) * TILE) / dayW));
  const lastCol = Math.min(days.length - 1, Math.ceil(((tile.x + 2) * TILE + width) / dayW));
  const top = (tile.y - 1) * TILE;
  const bottom = (tile.y + 2) * TILE + height;
  const dragged = preview ? keyOf(preview.event) : null;
  const rows = groups.map((g, i) => {
    const y = groups.slice(0, i).reduce((sum, x) => sum + rowHeight(x.lanes), HEADER_H);
    const near = y < bottom && y + rowHeight(g.lanes) > top;
    const firstLane = Math.floor((top - y - PAD) / BAR_H);
    const lastLane = Math.ceil((bottom - y - PAD) / BAR_H);
    const bars = g.bars.filter(
      (b) =>
        keyOf(b.event) === dragged ||
        (near && b.lane >= firstLane && b.lane <= lastLane && b.startCol <= lastCol && b.startCol + Math.max(b.span, labelCols) > firstCol),
    );
    return { ...g, bars, cols: near ? days.slice(firstCol, lastCol + 1) : [] };
  });

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <ScrollView contentContainerStyle={{ flexDirection: 'row', paddingBottom: 96 }} scrollEventThrottle={16} onScroll={(e) => scrolledTo('y', e.nativeEvent.contentOffset.y)}>
        <View style={{ width: labelW, borderRightWidth: 1, borderRightColor: t.border }}>
          <View style={{ height: HEADER_H, borderBottomWidth: 1, borderBottomColor: t.border }} />
          {groups.map((g) => (
            <View key={g.calendar?.id ?? 'none'} style={[styles.label, { height: rowHeight(g.lanes), borderBottomColor: t.border }]}>
              <View style={[styles.dot, { backgroundColor: g.calendar?.color ?? t.textFaint }]} />
              <Txt size="sm" weight="medium" numberOfLines={2} style={{ flex: 1 }}>
                {g.calendar?.name ?? T('noCalendarGroup')}
              </Txt>
            </View>
          ))}
        </View>
        <ScrollView ref={scrollRef} horizontal style={{ flex: 1 }} scrollEventThrottle={16} onScroll={(e) => scrolledTo('x', e.nativeEvent.contentOffset.x)}>
          <View style={{ width: dayW * days.length }}>
            <View style={{ height: HEADER_H, borderBottomWidth: 1, borderBottomColor: t.border }}>
              {days.slice(firstCol, lastCol + 1).map((d, k) => {
                const i = firstCol + k;
                const { d: n } = parseDayKey(d);
                // Three months: only the first day of each week gets a number.
                const number = zoom !== 92 || d === startOfWeek(d, settings.weekStart);
                return (
                  <View key={d} style={{ position: 'absolute', left: i * dayW, top: 0, height: HEADER_H, width: 110 }} pointerEvents="none">
                    {i === 0 || n === 1 ? (
                      <Txt size="xs" weight="semibold" color="textMuted" numberOfLines={1} style={styles.month}>
                        {formatMonthYear(locale, d)}
                      </Txt>
                    ) : null}
                    {number ? (
                      <Txt
                        size="xs"
                        tabular
                        numberOfLines={1}
                        weight={d === today ? 'bold' : 'regular'}
                        color={d === today ? 'accent' : isWeekend(d) ? 'holiday' : 'textMuted'}
                        style={{ position: 'absolute', bottom: 4, width: Math.max(dayW, 18), textAlign: 'center' }}
                      >
                        {zoom === 14 ? `${weekdayShort(locale, d)} ${n}` : n}
                      </Txt>
                    ) : null}
                  </View>
                );
              })}
            </View>
            {rows.map((g) => (
              <View key={g.calendar?.id ?? 'none'} style={{ height: rowHeight(g.lanes), borderBottomWidth: 1, borderBottomColor: t.border }}>
                {g.cols.map((d, k) => (
                  <Pressable
                    key={d}
                    accessibilityLabel={`${T('create')} ${g.calendar?.name ?? ''} ${d}`}
                    onPress={() => {
                      const draft = newDraft(d, 9 * 60, 10 * 60, true);
                      openCreate(draft && g.calendar ? { ...draft, calendarId: g.calendar.id } : draft);
                    }}
                    style={{
                      position: 'absolute',
                      left: (firstCol + k) * dayW,
                      width: dayW,
                      top: 0,
                      bottom: 0,
                      borderLeftWidth: zoom !== 92 || parseDayKey(d).d === 1 ? StyleSheet.hairlineWidth : 0,
                      borderLeftColor: t.border,
                      backgroundColor: d === today ? t.accentSoft : isWeekend(d) ? t.weekendTint : 'transparent',
                    }}
                  />
                ))}
                {g.bars.map((b) => {
                  const e = b.event as DisplayEvent;
                  const task = e.task;
                  const color = eventColor(e, calendars);
                  const done = task ? task.status === 'done' : !!e.doneAt;
                  const pct = task ? (progress.get(task.id) ?? 0) : 0;
                  const late = !!task?.dueDay && !done && task.dueDay < today;
                  const info = [e.title, eventTimeLabel(e, tz, settings.timeFormat), task ? T('progressPct', { n: pct }) : '']
                    .filter(Boolean)
                    .join(' · ');
                  const barW = Math.max(b.span * dayW - 2, 6);
                  const outside = barW < LABEL_W && !b.continuesAfter;
                  const canResize = !b.continuesAfter && (e.allDay || isSpanning(e));
                  return (
                    <Pressable
                      key={keyOf(e)}
                      accessibilityRole="button"
                      accessibilityLabel={info}
                      {...webProps({ title: info })}
                      onPress={isWeb ? undefined : () => openInstance(e)}
                      onPointerDown={isWeb ? (ev: RNPointerEvent) => begin(ev, { event: e, mode: 'move' }) : undefined}
                      style={[
                        styles.bar,
                        {
                          left: b.startCol * dayW + 1,
                          width: barW,
                          top: PAD + b.lane * BAR_H,
                          backgroundColor: withAlpha(color, t.tintAlpha + 0.06),
                          borderColor: late ? t.danger : 'transparent',
                          opacity: done ? 0.55 : 1,
                        },
                      ]}
                    >
                      {task ? <View style={[styles.progress, { width: `${pct}%`, backgroundColor: withAlpha(color, 0.4) }]} /> : null}
                      <View style={outside ? { position: 'absolute', left: barW + 3, width: labelCols * dayW - barW - 8 } : { flex: 1 }}>
                        <Txt size="xs" weight="medium" numberOfLines={1} color={done ? 'textFaint' : 'text'} style={done && { textDecorationLine: 'line-through' }}>
                          {e.title}
                        </Txt>
                      </View>
                      {task?.dueDay && !b.continuesAfter ? (
                        <View style={[styles.deadline, outside && styles.deadlineShort, { backgroundColor: late ? t.danger : color }]} />
                      ) : null}
                      {isWeb && canResize ? (
                        <View
                          onPointerDown={(ev: RNPointerEvent) => {
                            if (pointFrom(ev).pointerType === 'touch') return; // a finger opens the item
                            begin(ev, { event: e, mode: 'resize' });
                          }}
                          style={styles.handle}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8, borderBottomWidth: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  month: { position: 'absolute', top: 4, left: 4, width: 110 },
  bar: {
    position: 'absolute',
    height: BAR_H - 3,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 5,
    cursor: 'pointer',
  } as object,
  progress: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: radius.sm },
  deadline: { width: 8, height: 8, transform: [{ rotate: '45deg' }] },
  deadlineShort: { position: 'absolute', right: 3 },
  handle: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 7, cursor: 'ew-resize' } as object,
});
