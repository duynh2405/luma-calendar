/**
 * Month grid: 6 weeks. Each cell shows the solar date, lunar date and holiday;
 * events are bars laid out per week row (multi-day events span cells).
 * Mouse: drag an event to another day. Click empty cell → new all-day event.
 */
import { Plus } from 'lucide-react-native';
import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, type PointerEvent as RNPointerEvent, StyleSheet, useWindowDimensions, View } from 'react-native';

import { dayInfo } from '@/core/lunar/dayinfo';
import { layoutSpanRowVisible } from '@/core/layout/layout';
import { shiftEvent } from '@/core/model/draft';
import { type DayKey, diffDays, isWeekend, monthGridDays, parseDayKey } from '@/core/time/days';
import { todayKey } from '@/core/time/zone';
import { useLocale, useT, weekdayShort } from '@/i18n';
import { Txt } from '@/ui/primitives';
import { useTheme, withAlpha } from '@/ui/theme';

import { changeInstanceTime, type DisplayEvent, openInstance } from './actions';
import { clamp, EventBar, keyOf, newDraft, openCreate, useCalendarData, useDisplayEvents } from './shared';
import { pointFrom, type Pt, rectOf, usePointerDrag } from './use-pointer-drag';
import { useUi } from './ui-store';

const BAR_H = 22;
const CELL_HEADER_WIDE = 30;
/** Phone: two stacked lines (solar number, lunar date) because a cell is only ~50dp wide. */
const CELL_HEADER_COMPACT = 42;
const COMPACT_BELOW = 600;

export function MonthView({ cursor }: { cursor: DayKey }) {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const vi = locale === 'vi';
  const { settings, tz } = useCalendarData();
  const editor = useUi((s) => s.editor);
  const taskPanel = useUi((s) => s.taskPanel);
  const gridRef = useRef<ComponentRef<typeof View>>(null);
  const winW = useWindowDimensions().width;
  const compact = winW < COMPACT_BELOW;
  const wide = winW >= 1500;
  const CELL_HEADER = compact ? CELL_HEADER_COMPACT : CELL_HEADER_WIDE;
  const [rowHeight, setRowHeight] = useState(100);
  const [hoverDay, setHoverDay] = useState<DayKey | null>(null);
  const [preview, setPreview] = useState<{ event: DisplayEvent; deltaDays: number } | null>(null);

  const allDays = useMemo(() => monthGridDays(cursor, settings.weekStart), [cursor, settings.weekStart]);
  const cols = settings.showWeekends ? 7 : 5;
  const weeks = useMemo(() => {
    const rows: DayKey[][] = [];
    for (let i = 0; i < 6; i++) {
      const row = allDays.slice(i * 7, i * 7 + 7);
      rows.push(settings.showWeekends ? row : row.filter((d) => !isWeekend(d)));
    }
    return rows;
  }, [allDays, settings.showWeekends]);
  const events = useDisplayEvents(allDays[0], allDays[41]);

  const displayEvents = useMemo(() => {
    if (!preview) return events;
    const ghost: DisplayEvent = { ...preview.event, ...shiftEvent(preview.event, tz, preview.deltaDays * 1440) };
    return events.map((e) => (keyOf(e) === keyOf(ghost) ? ghost : e));
  }, [events, preview, tz]);

  const rowBars = useMemo(
    () => weeks.map((row) => layoutSpanRowVisible(displayEvents, row, tz, true)),
    [weeks, displayEvents, tz],
  );

  const { m: curMonth } = parseDayKey(cursor);
  const today = todayKey(tz);
  const maxLanes = Math.max(0, Math.floor((rowHeight - CELL_HEADER - 4) / BAR_H));

  function cellAt(pt: Pt): DayKey | null {
    const r = rectOf(gridRef);
    if (!r) return null;
    const c = clamp(Math.floor(((pt.x - r.left) / r.width) * cols), 0, cols - 1);
    const w = clamp(Math.floor(((pt.y - r.top) / r.height) * 6), 0, 5);
    return weeks[w][c] ?? null;
  }

  const beginDrag = usePointerDrag<{ event: DisplayEvent; day: DayKey }>({
    onMove(pt, _s, d) {
      const day = cellAt(pt);
      if (day) setPreview({ event: d.event, deltaDays: diffDays(day, d.day) });
    },
    onEnd(pt, _s, d, moved) {
      setPreview(null);
      if (!moved) {
        openInstance(d.event);
        return;
      }
      const day = cellAt(pt);
      const delta = day ? diffDays(day, d.day) : 0;
      if (delta) {
        changeInstanceTime(d.event, shiftEvent(d.event, tz, delta * 1440), 'event-moved');
      }
    },
    onCancel: () => setPreview(null),
  });

  const beginCellPress = usePointerDrag<{ day: DayKey }>({
    onEnd(_pt, _s, d, moved) {
      if (!moved) {
        useUi.getState().setCursor(d.day);
        openCreate(newDraft(d.day, 9 * 60, 10 * 60, true));
      }
    },
  });

  const selectedId =
    editor?.mode === 'edit' ? (editor.instance?.instanceKey ?? editor.id) : taskPanel ? `task:${taskPanel.id}` : null;
  const isWeb = Platform.OS === 'web';

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.weekHeader, { borderBottomColor: t.border }]}>
        {weeks[0].map((d) => (
          <View key={d} style={styles.weekHeaderCell}>
            <Txt size="xs" weight="medium" color="textMuted">
              {weekdayShort(locale, d)}
            </Txt>
          </View>
        ))}
      </View>
      <View ref={gridRef} style={{ flex: 1 }}>
        {weeks.map((row, w) => {
          const bars = rowBars[w];
          // Bars beyond the visible lanes are counted per day as "+N".
          const hiddenPerCol = new Array(row.length).fill(0);
          for (const b of bars) {
            if (b.lane >= maxLanes) for (let c = b.startCol; c < b.startCol + b.span; c++) hiddenPerCol[c]++;
          }
          const lanesShown = hiddenPerCol.some((n) => n > 0) ? Math.max(0, maxLanes - 1) : maxLanes;
          if (lanesShown < maxLanes) {
            hiddenPerCol.fill(0);
            for (const b of bars) {
              if (b.lane >= lanesShown) for (let c = b.startCol; c < b.startCol + b.span; c++) hiddenPerCol[c]++;
            }
          }
          return (
            <View
              key={w}
              style={[styles.weekRow, { borderBottomColor: t.border }]}
              onLayout={w === 0 ? (e) => setRowHeight(e.nativeEvent.layout.height) : undefined}
            >
              {row.map((d, c) => {
                const info = dayInfo(d);
                const inMonth = parseDayKey(d).m === curMonth;
                const isToday = d === today;
                const isSelected = d === cursor;
                const holiday = settings.showHolidays ? info.holidays[0] : undefined;
                return (
                  <Pressable
                    key={d}
                    style={[
                      styles.cell,
                      { borderLeftColor: t.border },
                      (!inMonth || isWeekend(d)) && { backgroundColor: t.weekendTint },
                      isToday && !isSelected && { backgroundColor: t.cellToday },
                      isSelected && { backgroundColor: t.accentSoft, borderTopColor: t.accent, borderTopWidth: 2 },
                    ]}
                    onPointerDown={isWeb ? ((e: RNPointerEvent) => beginCellPress(e, { day: d })) : undefined}
                    onPress={
                      isWeb
                        ? undefined
                        : () => {
                            useUi.getState().setCursor(d);
                            openCreate(newDraft(d, 9 * 60, 10 * 60, true));
                          }
                    }
                    onHoverIn={() => {
                      setHoverDay(d);
                      useUi.getState().setHoverDay(d);
                    }}
                    onHoverOut={() => {
                      setHoverDay((h) => (h === d ? null : h));
                      if (useUi.getState().hoverDay === d) useUi.getState().setHoverDay(null);
                    }}
                    accessibilityLabel={d}
                  >
                    <View style={[styles.cellHeader, compact && styles.cellHeaderCompact, { height: CELL_HEADER }]}>
                      <Pressable
                        onPress={() => {
                          useUi.getState().setCursor(d);
                          useUi.getState().setView('day');
                        }}
                        onPointerDown={(e: { stopPropagation: () => void }) => e.stopPropagation()}
                        style={[
                          styles.dateBadge,
                          compact && { minWidth: 22, height: 22, borderRadius: 11 },
                          isToday && { backgroundColor: t.accent },
                          isSelected && { borderWidth: 2, borderColor: t.accent },
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel={`${T('viewDay')} ${d}`}
                      >
                        <Txt
                          size={compact ? 'sm' : 'md'}
                          weight={isToday ? 'bold' : 'semibold'}
                          color={isToday ? 'accentText' : !inMonth ? 'textFaint' : holiday ? 'holiday' : 'text'}
                          tabular
                        >
                          {`${Number(d.slice(8))}/${parseDayKey(d).m}`}
                        </Txt>
                      </Pressable>
                      {compact ? null : holiday ? (
                        <Txt size="xs" color="holiday" numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
                          {wide ? `${holiday.icon} ${holiday.name[locale]}` : holiday.icon}
                        </Txt>
                      ) : (
                        <View style={{ flex: 1 }} />
                      )}
                      {settings.showLunar ? (
                        <Txt size="xs" weight={info.isLunarMarker ? 'medium' : 'regular'} color={info.isLunarMarker || (compact && holiday) ? 'holiday' : 'lunar'} tabular numberOfLines={1}>
                          {`${info.lunar.day}/${info.lunar.month}${info.lunar.leap ? 'N' : ''}${compact ? '' : ` ${vi ? 'ÂL' : 'LN'}`}`}
                        </Txt>
                      ) : null}
                    </View>
                    {hoverDay === d ? (
                      <View pointerEvents="none" style={[styles.plusWrap, { top: CELL_HEADER }]}>
                        <View style={[styles.plus, { backgroundColor: withAlpha(t.accent, 0.14), borderColor: withAlpha(t.accent, 0.55) }]}>
                          <Plus size={24} color={t.accent} strokeWidth={2} />
                        </View>
                      </View>
                    ) : null}
                    {hiddenPerCol[c] > 0 ? (
                      <Pressable
                        style={[styles.more, { top: CELL_HEADER + lanesShown * BAR_H }]}
                        onPress={() => {
                          useUi.getState().setCursor(d);
                          useUi.getState().setView('day');
                        }}
                        onPointerDown={(e: { stopPropagation: () => void }) => e.stopPropagation()}
                      >
                        <Txt size="xs" weight="medium" color="textMuted">
                          {T('moreEvents', { n: hiddenPerCol[c] })}
                        </Txt>
                      </Pressable>
                    ) : null}
                  </Pressable>
                );
              })}
              {bars
                .filter((b) => b.lane < lanesShown)
                .map((b) => (
                  <View
                    key={keyOf(b.event)}
                    style={{
                      position: 'absolute',
                      top: CELL_HEADER + b.lane * BAR_H,
                      left: `${(b.startCol / row.length) * 100}%`,
                      width: `${(b.span / row.length) * 100}%`,
                      paddingHorizontal: 3,
                    }}
                  >
                    <EventBar
                      event={b.event}
                      compact={b.span === 1 && !b.event.allDay}
                      showTime
                      continuesBefore={b.continuesBefore}
                      continuesAfter={b.continuesAfter}
                      selected={selectedId === keyOf(b.event)}
                      ghost={!!preview && keyOf(preview.event) === keyOf(b.event)}
                      onPointerDown={
                        isWeb ? (e) => beginDrag(e, { event: b.event as DisplayEvent, day: cellAt(pointFrom(e)) ?? row[b.startCol] }) : undefined
                      }
                      onPress={isWeb ? undefined : () => openInstance(b.event as DisplayEvent)}
                    />
                  </View>
                ))}
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  weekHeader: { flexDirection: 'row', borderBottomWidth: 1 },
  weekHeaderCell: { flex: 1, alignItems: 'center', paddingVertical: 6 },
  weekRow: { flex: 1, flexDirection: 'row', borderBottomWidth: 1, minHeight: 72 },
  cell: { flex: 1, borderLeftWidth: 1, minWidth: 0 },
  cellHeaderCompact: { flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: 0 },
  cellHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  dateBadge: { minWidth: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  plusWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  plus: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  more: { position: 'absolute', left: 6, height: BAR_H, justifyContent: 'center' },
});
