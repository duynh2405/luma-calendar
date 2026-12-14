/**
 * Morning summary (pure): one notification per day listing that day's events and tasks plus the overdue count.
 * Planned a week ahead so it still arrives when the app stays closed; every data change replans it.
 * The user picks the time, so quiet hours do not move it.
 */
import type { CalendarEvent, Task } from '../model/types';
import { expandEvents } from '../recurrence/expand';
import { addDays, type DayKey } from '../time/days';
import { instantToWall, wallToInstant } from '../time/zone';
import { OVERDUE_NUDGE_DAYS, type PlannedReminder } from './reminders';

export const DIGEST_DAYS = 7;
const MAX_LINES = 4;

const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function planDigest(input: {
  events: CalendarEvent[];
  tasks: Task[];
  tz: string;
  nowMs: number;
  /** Minutes since midnight; null = off. */
  atMin: number | null | undefined;
  locale: 'vi' | 'en';
}): PlannedReminder[] {
  const { tz, nowMs, atMin } = input;
  if (atMin === null || atMin === undefined) return [];
  const vi = input.locale === 'vi';
  const today = instantToWall(nowMs, tz).day;
  const open = input.tasks.filter((t) => !t.deletedAt && t.dueDay && t.status !== 'done' && t.status !== 'cancelled');
  const instances = expandEvents(input.events.filter((e) => !e.deletedAt), today, addDays(today, DIGEST_DAYS), tz)
    .filter((e) => !e.doneAt)
    .map((e) => {
      if (e.allDay) return { title: e.title, first: e.start, last: addDays(e.end, -1), min: null };
      const s = instantToWall(e.start, tz);
      // An event ending at midnight does not belong to the next day.
      const last = instantToWall(Math.max(Date.parse(e.start), Date.parse(e.end) - 1), tz).day;
      return { title: e.title, first: s.day, last, min: s.minutes };
    });

  const out: PlannedReminder[] = [];
  for (let i = 0; i <= DIGEST_DAYS && out.length < DIGEST_DAYS; i++) {
    const day: DayKey = addDays(today, i);
    const fireAt = wallToInstant(day, atMin, tz);
    if (Date.parse(fireAt) <= nowMs) continue;

    const events = instances.filter((e) => e.first <= day && day <= e.last);
    const due = open.filter((t) => t.dueDay === day);
    const late = open.filter((t) => t.dueDay! < day);
    // Old overdue tasks are counted but do not cause a summary on their own, or it would never stop.
    const recentlyLate = late.some((t) => t.dueDay! >= addDays(day, -OVERDUE_NUDGE_DAYS));
    if (!events.length && !due.length && !recentlyLate) continue;

    // Timed items in order, then the ones without a time (all day, or continuing from an earlier day).
    const rows = [
      ...events.map((e) => ({ title: e.title, min: e.first === day ? e.min : null })),
      ...due.map((t) => ({ title: t.title, min: t.dueMin })),
    ].sort((a, b) => (a.min ?? 1440) - (b.min ?? 1440));
    const lines = rows.slice(0, MAX_LINES).map((r) => (r.min === null ? r.title : `${hhmm(r.min)} ${r.title}`));
    if (rows.length > MAX_LINES) lines.push(vi ? `và ${rows.length - MAX_LINES} mục khác` : `and ${rows.length - MAX_LINES} more`);

    const counts = [
      events.length ? (vi ? `${events.length} lịch` : `${events.length} event${events.length > 1 ? 's' : ''}`) : '',
      due.length ? (vi ? `${due.length} việc` : `${due.length} task${due.length > 1 ? 's' : ''}`) : '',
      late.length ? (vi ? `${late.length} quá hạn` : `${late.length} overdue`) : '',
    ].filter(Boolean);

    out.push({
      id: `d:${day}`,
      fireAt,
      title: `${vi ? 'Hôm nay' : 'Today'}: ${counts.join(', ')}`,
      text: lines.join('\n') || (vi ? 'Mở Luma để xem việc quá hạn.' : 'Open Luma to see overdue tasks.'),
      startsAt: fireAt,
      allDay: true,
      offsetMin: 0,
      kind: 'digest',
      refId: '',
      day,
    });
  }
  return out;
}
