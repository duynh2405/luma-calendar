/**
 * Top of the Upcoming screen: the next real appointment with the time left, then overdue tasks
 * with one-tap "move to tomorrow" (no ticking off here). Both always count from the real today (not the viewed day).
 */
import { CalendarClock, MapPin, TriangleAlert } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { listConflicts } from '@/core/layout/conflicts';
import { expandEvents } from '@/core/recurrence/expand';
import { formatRemaining } from '@/core/time/remaining';
import { bucketTasks } from '@/core/tasks/tasks';
import { addDays, type DayKey } from '@/core/time/days';
import { instantToWall } from '@/core/time/zone';
import { useData } from '@/data/store';
import { formatShortDate, useLocale, useT } from '@/i18n';
import { Button, Txt } from '@/ui/primitives';
import { radius, useTheme, withAlpha } from '@/ui/theme';

import { openInstance, safely, type DisplayEvent } from '../calendar/actions';
import { eventTimeLabel, useCalendarData } from '../calendar/shared';
import { useUi } from '../calendar/ui-store';

export function UpcomingExtras({ today, nowMs, next }: { today: DayKey; nowMs: number; next: DisplayEvent | null }) {
  return (
    <View style={{ gap: 12 }}>
      {next ? <NextAppointment next={next} nowMs={nowMs} /> : null}
      <Conflicts today={today} nowMs={nowMs} />
      <Overdue today={today} />
    </View>
  );
}

function NextAppointment({ next, nowMs }: { next: DisplayEvent; nowMs: number }) {
  const t = useTheme();
  const vi = useLocale() === 'vi';
  const { settings, tz } = useCalendarData();
  const left = formatRemaining(Date.parse(next.start), nowMs, vi ? 'vi' : 'en');
  return (
    <Pressable
      onPress={() => openInstance(next)}
      accessibilityRole="button"
      accessibilityLabel={`${vi ? 'Cuộc hẹn tiếp theo' : 'Next appointment'}: ${next.title}. ${left.text}`}
      style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 14, borderRadius: radius.lg, backgroundColor: t.accentSoft, minHeight: 64 }}
    >
      <CalendarClock size={22} color={t.accent} strokeWidth={1.75} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Txt size="xs" color="textMuted">{vi ? 'Cuộc hẹn tiếp theo' : 'Next appointment'}</Txt>
        <Txt weight="semibold" numberOfLines={2}>{next.title}</Txt>
        <Txt size="sm" color="textMuted">
          {formatShortDate(vi ? 'vi' : 'en', instantToWall(next.start, tz).day)} · {eventTimeLabel(next, tz, settings.timeFormat)}
        </Txt>
        {next.location ? (
          <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
            <MapPin size={12} color={t.textMuted} strokeWidth={1.75} />
            <Txt size="xs" color="textMuted" numberOfLines={1}>{next.location}</Txt>
          </View>
        ) : null}
      </View>
      <Txt weight="semibold" color="accent" style={{ textAlign: 'right', maxWidth: 110 }}>{left.text}</Txt>
    </Pressable>
  );
}

/** Appointments that overlap in the next 30 days; tap one to open the later of the two. */
function Conflicts({ today, nowMs }: { today: DayKey; nowMs: number }) {
  const t = useTheme();
  const T = useT();
  const locale = useLocale();
  const { events, settings, tz } = useCalendarData();
  const list = useMemo(() => listConflicts(expandEvents(events, today, addDays(today, 30), tz), nowMs), [events, today, tz, nowMs]);
  if (!list.length) return null;
  return (
    <View style={{ gap: 4, padding: 12, borderRadius: radius.lg, backgroundColor: t.warningSoft }}>
      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
        <TriangleAlert size={16} color={t.warning} strokeWidth={1.75} />
        <Txt size="sm" weight="semibold" color="warning">{T('conflictsSoon', { n: list.length })}</Txt>
      </View>
      {list.slice(0, 3).map(({ a, b }) => (
        <Pressable key={`${a.instanceKey}|${b.instanceKey}`} onPress={() => openInstance(b)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Txt size="sm" numberOfLines={2}>{a.title} × {b.title}</Txt>
          <Txt size="xs" color="textMuted">
            {formatShortDate(locale, instantToWall(b.start, tz).day)} · {eventTimeLabel(a, tz, settings.timeFormat)} × {eventTimeLabel(b, tz, settings.timeFormat)}
          </Txt>
        </Pressable>
      ))}
      {list.length > 3 ? <Txt size="xs" color="textMuted">{T('andMore', { n: list.length - 3 })}</Txt> : null}
    </View>
  );
}

function Overdue({ today }: { today: DayKey }) {
  const t = useTheme();
  const vi = useLocale() === 'vi';
  const { tasks } = useCalendarData();
  const overdue = useMemo(() => bucketTasks(tasks, today).overdue, [tasks, today]);
  if (!overdue.length) return null;
  const shown = overdue.slice(0, 5);
  return (
    <View style={{ gap: 8, padding: 12, borderRadius: radius.lg, backgroundColor: withAlpha(t.danger, 0.08) }}>
      <Txt size="sm" weight="semibold" color="danger">
        {vi ? `Quá hạn (${overdue.length})` : `Overdue (${overdue.length})`}
      </Txt>
      {shown.map((task) => (
        <View key={task.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Pressable onPress={() => useUi.getState().openTask(task.id)} accessibilityRole="button" style={{ flex: 1, minWidth: 140, minHeight: 44 }}>
            <Txt numberOfLines={2}>{task.title}</Txt>
            <Txt size="xs" color="textMuted">
              {vi ? 'Hạn' : 'Due'} {formatShortDate(vi ? 'vi' : 'en', task.dueDay as DayKey)}
            </Txt>
          </Pressable>
          <Button
            size="sm"
            label={vi ? 'Dời sang mai' : 'Move to tomorrow'}
            onPress={() => safely(() => useData.getState().updateTask(task.id, { dueDay: addDays(today, 1) }), 'task-updated')}
          />
        </View>
      ))}
      {overdue.length > shown.length ? (
        <Txt size="xs" color="textMuted">{vi ? `và ${overdue.length - shown.length} việc nữa` : `and ${overdue.length - shown.length} more`}</Txt>
      ) : null}
    </View>
  );
}
