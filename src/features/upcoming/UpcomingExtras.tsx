/**
 * Top of the Upcoming screen: the next real appointment with the time left, then overdue tasks
 * with one-tap "move to tomorrow" / "done". Both always count from the real today (not the viewed day).
 */
import { CalendarClock, Check, MapPin } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { formatRemaining, pickNextAppointment } from '@/core/time/remaining';
import { bucketTasks } from '@/core/tasks/tasks';
import { addDays, type DayKey } from '@/core/time/days';
import { instantToWall } from '@/core/time/zone';
import { useData } from '@/data/store';
import { formatShortDate, useLocale } from '@/i18n';
import { Button, Txt } from '@/ui/primitives';
import { radius, useTheme, withAlpha } from '@/ui/theme';

import { openInstance } from '../calendar/actions';
import { eventTimeLabel, useCalendarData, useDisplayEvents } from '../calendar/shared';

export function UpcomingExtras({ today, nowMs }: { today: DayKey; nowMs: number }) {
  return (
    <View style={{ gap: 12 }}>
      <NextAppointment today={today} nowMs={nowMs} />
      <Overdue today={today} />
    </View>
  );
}

function NextAppointment({ today, nowMs }: { today: DayKey; nowMs: number }) {
  const t = useTheme();
  const vi = useLocale() === 'vi';
  const { settings, tz } = useCalendarData();
  const items = useDisplayEvents(today, addDays(today, 30));
  const next = useMemo(
    () => pickNextAppointment(items.filter((e) => !e.task), nowMs, (e) => !!e.doneAt),
    [items, nowMs],
  );
  if (!next) return null;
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
          <View style={{ flex: 1, minWidth: 140 }}>
            <Txt numberOfLines={2}>{task.title}</Txt>
            <Txt size="xs" color="textMuted">
              {vi ? 'Hạn' : 'Due'} {formatShortDate(vi ? 'vi' : 'en', task.dueDay as DayKey)}
            </Txt>
          </View>
          <Button
            size="sm"
            label={vi ? 'Dời sang mai' : 'Move to tomorrow'}
            onPress={() => useData.getState().updateTask(task.id, { dueDay: addDays(today, 1) })}
          />
          <Pressable
            onPress={() => useData.getState().toggleTaskDone(task.id)}
            accessibilityRole="button"
            accessibilityLabel={vi ? `Xong: ${task.title}` : `Done: ${task.title}`}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22, borderWidth: 1.5, borderColor: t.accent }}
          >
            <Check size={18} color={t.accent} strokeWidth={2.5} />
          </Pressable>
        </View>
      ))}
      {overdue.length > shown.length ? (
        <Txt size="xs" color="textMuted">{vi ? `và ${overdue.length - shown.length} việc nữa ở tab Công việc` : `and ${overdue.length - shown.length} more in Tasks`}</Txt>
      ) : null}
    </View>
  );
}
