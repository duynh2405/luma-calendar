import { ChevronRight, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { PanResponder, Pressable, ScrollView, Text, View } from 'react-native';

import { groupCalendarDays } from '@/core/layout/layout';
import { dayInfo } from '@/core/lunar/dayinfo';
import { type DayKey, isWeekend, monthGridDays } from '@/core/time/days';
import { todayKey } from '@/core/time/zone';
import { eventColor, useData } from '@/data/store';
import { formatLongDate, lunarCellLabel, useLocale, useT, weekdayShort } from '@/i18n';
import { Button, Dialog, Field, Txt } from '@/ui/primitives';
import { useTheme, withAlpha } from '@/ui/theme';

import { openInstance, safely } from './actions';
import { eventTimeLabel, keyOf, newDraft, openCreate, useCalendarData, useDisplayEvents } from './shared';
import { useUi } from './ui-store';

export function PhoneMonth({ cursor }: { cursor: DayKey }) {
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      g.numberActiveTouches === 1 && Math.abs(g.dx) > 16 && Math.abs(g.dx) > 2 * Math.abs(g.dy),
    onPanResponderRelease: (_, g) => {
      if (Math.abs(g.dx) >= 55 && Math.abs(g.dx) > 1.6 * Math.abs(g.dy)) {
        useUi.getState().step(g.dx < 0 ? 1 : -1);
      }
    },
  }), []);
  const theme = useTheme();
  const locale = useLocale();
  const T = useT();
  const { settings, tz, calendars } = useCalendarData();
  const today = todayKey(tz);
  const days = useMemo(() => monthGridDays(cursor, settings.weekStart), [cursor, settings.weekStart]);
  const events = useDisplayEvents(days[0], days[41]);
  const start = days[0];
  const end = days[41];
  const byDay = useMemo(() => groupCalendarDays(events, start, end, tz), [events, start, end, tz]);
  const [taskTitle, setTaskTitle] = useState<string | null>(null);
  function saveTask() {
    const title = taskTitle?.trim();
    if (!title) return;
    const id = safely(() => useData.getState().createTask({ title, dueDay: cursor }), 'task-created');
    if (id) setTaskTitle(null);
  }
  const visible = settings.showWeekends ? days : days.filter(d => !isWeekend(d));
  const cols = settings.showWeekends ? 7 : 5;
  const selected = [...(byDay.get(cursor) ?? [])].sort((a,b) =>
    Number(b.allDay) - Number(a.allDay) || a.start.localeCompare(b.start));
  const info = dayInfo(cursor);
  return (
    <View style={{ flex: 1 }}>
      {/* The weekday row stays put while the month and the day list scroll under it. */}
      <View style={{ flexDirection: 'row', paddingHorizontal: 12, paddingTop: 10, paddingBottom: 8, borderBottomWidth: 1, borderColor: theme.border }}>
        {visible.slice(0, cols).map(day => (
          <Txt key={day} size="xs" color="textMuted" style={{ flex: 1, textAlign: 'center' }}>{weekdayShort(locale, day)}</Txt>
        ))}
      </View>
    <ScrollView key={start} contentContainerStyle={{ padding: 12, paddingTop: 6, paddingBottom: 100 }}>
      <View {...swipe.panHandlers}>
      {Array.from({ length: 6 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {visible.slice(row * cols, (row + 1) * cols).map(day => {
            const active = day === cursor;
            const details = dayInfo(day);
            const list = byDay.get(day) ?? [];
            const holiday = settings.showHolidays ? details.holidays[0] : undefined;
            const otherMonth = day.slice(0,7) !== cursor.slice(0,7);
            return (
              <Pressable key={day} accessibilityRole="button" accessibilityState={{ selected: active }}
                accessibilityLabel={formatLongDate(locale, day) + (holiday ? ', ' + holiday.name[locale] : '') + ', ' + list.length + (locale === 'vi' ? ' mục' : ' items')}
                onPress={() => useUi.getState().setCursor(day)}
                style={({ pressed }) => ({ flex: 1, margin: 1, borderRadius: 14, minHeight: 74, alignItems: 'center',
                  justifyContent: 'flex-start', paddingTop: 6, borderWidth: 1, borderColor: day === today ? theme.accent : 'transparent',
                  opacity: pressed ? 0.72 : 1, backgroundColor: active ? theme.accent : pressed ? theme.accentSoft : holiday && !otherMonth ? withAlpha(theme.holiday, 0.11) : 'transparent' })}>
                <Txt weight="semibold" tabular style={{ color: active ? theme.accentText : otherMonth ? theme.textMuted : holiday ? theme.holiday : theme.text }}>
                  {Number(day.slice(-2))}
                </Txt>
                {settings.showLunar ? <Txt size="xs" style={{ color: active ? theme.accentText : details.isLunarMarker ? theme.holiday : theme.textMuted }}>
                  {lunarCellLabel(details.lunar)}
                </Txt> : null}
                {holiday ? (
                  // Icon on its own line so the short name keeps the full cell width.
                  <View style={{ alignSelf: 'stretch', alignItems: 'center', opacity: otherMonth && !active ? 0.55 : 1 }}>
                    <Text allowFontScaling={false} style={{ fontSize: 11, lineHeight: 14 }}>{holiday.icon}</Text>
                    <Text allowFontScaling={false} numberOfLines={1} style={{ fontSize: 9, lineHeight: 12, color: active ? theme.accentText : theme.holiday }}>
                      {holiday.short[locale]}
                    </Text>
                  </View>
                ) : null}
                <View style={{ height: 5, flexDirection: 'row', gap: 2 }}>
                  {list.slice(0,3).map(e => <View key={keyOf(e)} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: active ? theme.accentText : eventColor(e, calendars) }} />)}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
      </View>
      <View style={{ marginTop: 12, borderTopWidth: 1, borderColor: theme.border, minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${T('openFullDay')}: ${formatLongDate(locale, cursor)}`}
          onPress={() => useUi.getState().setView('day')}
          style={{ flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center' }}>
          <Txt size="lg" weight="semibold" style={{ flex: 1 }}>{formatLongDate(locale, cursor)}</Txt>
          <ChevronRight size={20} color={theme.accent} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
        <Button variant="primary" icon={Plus} label={T('addForDay')} style={{ minHeight: 48, flexGrow: 1 }} onPress={() => setTaskTitle('')} />
        <Button label={T('newEvent')} style={{ minHeight: 48, flexGrow: 1 }}
          onPress={() => openCreate(newDraft(cursor, 9 * 60, 9 * 60 + settings.defaultDurationMin))} />
      </View>
      {taskTitle !== null ? (
        <Dialog visible title={T('addForDay')} onClose={() => setTaskTitle(null)} footer={
          <>
            <Button label={T('cancel')} onPress={() => setTaskTitle(null)} />
            <Button variant="primary" label={T('save')} disabled={!taskTitle.trim()} onPress={saveTask} />
          </>
        }>
          <Field autoFocus label={formatLongDate(locale, cursor)} placeholder={T('addTask')}
            value={taskTitle} onChangeText={setTaskTitle} returnKeyType="done" onSubmitEditing={saveTask} />
        </Dialog>
      ) : null}
      {settings.showHolidays && info.holidays.length ? <Txt color="holiday">{info.holidays.map(h => h.name[locale]).join(' · ')}</Txt> : null}
      {!selected.length ? <Txt color="textMuted">{T('noEvents')}</Txt> : null}
      {selected.map(e => (
        <Pressable key={keyOf(e)} accessibilityRole="button" onPress={() => openInstance(e)}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, minHeight: 54,
            backgroundColor: pressed ? theme.accentSoft : theme.surface, borderRadius: 12, marginTop: 6 })}>
          <View style={{ backgroundColor: eventColor(e, calendars), width: 4, borderRadius: 2, alignSelf: 'stretch' }} />
          <View style={{ flex: 1 }}>
            <Txt size="xs" color="textMuted">{e.task ? T('taskLabel') : e.allDay ? T('allDay') : eventTimeLabel(e, tz, settings.timeFormat)}</Txt>
            <Txt weight="medium" style={{ textDecorationLine: (e.task ? e.task.status === 'done' : e.doneAt) ? 'line-through' : 'none' }}>{e.title}</Txt>
          </View>
        </Pressable>
      ))}
    </ScrollView>
    </View>
  );
}
