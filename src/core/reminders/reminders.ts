/**
 * Reminder planning (pure). Turns events/tasks into the list of notifications that should be
 * scheduled with the OS: stable ids, fire times in the future, soonest first, capped (iOS keeps 64).
 *
 *  - Timed event: fires `offset` minutes before its start.
 *  - All-day event / task without a time: counts as 09:00 that day (display zone).
 *  - Done, cancelled, deleted items never fire; recurring events are expanded over the horizon.
 */
import { MAX_REMINDER_MIN } from '../model/defaults';
import type { CalendarEvent, ID, Task } from '../model/types';
import { expandEvents } from '../recurrence/expand';
import { addDays, type DayKey } from '../time/days';
import { instantToWall, wallToInstant } from '../time/zone';

export const DEFAULT_ALL_DAY_MIN = 9 * 60;
export const MAX_SCHEDULED = 60;
/** Overdue tasks are nudged each morning for this many days after the deadline. */
export const OVERDUE_NUDGE_DAYS = 7;

/** Quiet hours: minutes since midnight; may wrap past midnight (e.g. 22:00 → 07:00). start === end means off. */
export interface QuietHours {
  startMin: number;
  endMin: number;
}

/** If `ms` falls inside the quiet window (display zone), return the moment the window ends; otherwise `ms`. */
export function shiftOutOfQuiet(ms: number, q: QuietHours | null | undefined, tz: string): number {
  if (!q || q.startMin === q.endMin) return ms;
  const w = instantToWall(ms, tz);
  const m = w.minutes;
  const wraps = q.startMin > q.endMin;
  const inside = wraps ? m >= q.startMin || m < q.endMin : m >= q.startMin && m < q.endMin;
  if (!inside) return ms;
  // Window ends today if we're before its end (after-midnight part, or non-wrapping), otherwise tomorrow.
  const endDay = wraps && m >= q.startMin ? addDays(w.day, 1) : w.day;
  return Date.parse(wallToInstant(endDay, q.endMin, tz));
}

/** True only when even the latest selected alert has expired for this occurrence. */
export function missedAllOffsets(startMs: number, offsets: number[], nowMs: number, tz: string, quiet?: QuietHours) {
  return startMs > nowMs && offsets.length > 0 &&
    offsets.every(min => shiftOutOfQuiet(startMs - min * 60_000, quiet, tz) <= nowMs);
}

export interface PlannedReminder {
  /** Stable: same item + occurrence + offset → same id, so rescheduling never duplicates. */
  id: string;
  fireAt: string;
  title: string;
  /** Start of the thing being reminded about (ISO). */
  startsAt: string;
  allDay: boolean;
  offsetMin: number;
  /** 'digest' = the morning summary (digest.ts); it carries its own `text`. */
  kind: 'event' | 'task' | 'digest';
  text?: string;
  /** Task already past its deadline: a daily nudge at 09:00 instead of a before-start reminder. */
  overdue?: boolean;
  refId: ID;
  day: DayKey;
}

export function planReminders(input: {
  events: CalendarEvent[];
  tasks: Task[];
  tz: string;
  nowMs: number;
  horizonDays?: number;
  limit?: number;
  quiet?: QuietHours | null;
}): PlannedReminder[] {
  const { events, tasks, tz, nowMs } = input;
  const today = instantToWall(nowMs, tz).day;
  // A reminder set "N days before" must be scheduled while its event is still N days beyond the plain horizon,
  // otherwise it would already be in the past by the time the event enters the window.
  let maxOffsetMin = 0;
  for (const records of [events, tasks]) {
    for (const item of records) {
      if (item.deletedAt) continue;
      for (const offset of item.reminders ?? []) {
        if (Number.isFinite(offset) && offset <= MAX_REMINDER_MIN) maxOffsetMin = Math.max(maxOffsetMin, offset);
      }
    }
  }
  const to = addDays(today, (input.horizonDays ?? 30) + Math.ceil(maxOffsetMin / 1440));
  const out: PlannedReminder[] = [];

  const push = (p: Omit<PlannedReminder, 'fireAt' | 'id'> & { baseMs: number; key: string }) => {
    const rawMs = p.baseMs - p.offsetMin * 60_000;
    if (!Number.isFinite(rawMs) || p.offsetMin < 0 || p.offsetMin > MAX_REMINDER_MIN) return;
    const fireMs = shiftOutOfQuiet(rawMs, input.quiet, tz);
    if (fireMs <= nowMs) return;
    const { baseMs: _b, key, ...rest } = p;
    out.push({ ...rest, id: `${key}|${p.offsetMin}`, fireAt: new Date(fireMs).toISOString() });
  };

  for (const e of expandEvents(events.filter((x) => !x.deletedAt), addDays(today, -1), to, tz)) {
    if (e.doneAt || !e.reminders?.length) continue;
    const startMs = e.allDay ? Date.parse(wallToInstant(e.start, DEFAULT_ALL_DAY_MIN, tz)) : Date.parse(e.start);
    const day = e.allDay ? e.start : instantToWall(e.start, tz).day;
    for (const offsetMin of new Set(e.reminders)) {
      push({
        baseMs: startMs,
        key: `e:${e.masterId ?? e.id}:${e.occurrenceDay ?? day}`,
        title: e.title,
        startsAt: new Date(startMs).toISOString(),
        allDay: e.allDay,
        offsetMin,
        kind: 'event',
        refId: e.masterId ?? e.id,
        day,
      });
    }
  }

  for (const t of tasks) {
    if (t.deletedAt || !t.dueDay || !t.reminders?.length || t.status === 'done' || t.status === 'cancelled') continue;
    if (t.dueDay > to) continue;
    const startMs = Date.parse(wallToInstant(t.dueDay, t.dueMin ?? DEFAULT_ALL_DAY_MIN, tz));
    for (const offsetMin of new Set(t.reminders)) {
      push({
        baseMs: startMs,
        key: `t:${t.id}:${t.dueDay}`,
        title: t.title,
        startsAt: new Date(startMs).toISOString(),
        allDay: t.dueMin === null,
        offsetMin,
        kind: 'task',
        refId: t.id,
        day: t.dueDay,
      });
    }
    if (startMs <= nowMs) {
      // Overdue: one nudge per morning (09:00) for a week, then give up.
      for (let i = 0; i <= OVERDUE_NUDGE_DAYS; i++) {
        const day = addDays(today, i);
        if (day > addDays(t.dueDay, OVERDUE_NUDGE_DAYS)) break;
        const rawMs = Date.parse(wallToInstant(day, DEFAULT_ALL_DAY_MIN, tz));
        const fireMs = shiftOutOfQuiet(rawMs, input.quiet, tz);
        if (fireMs <= nowMs) continue;
        out.push({
          id: `o:${t.id}:${t.dueDay}:${day}`,
          fireAt: new Date(fireMs).toISOString(),
          title: t.title,
          startsAt: new Date(startMs).toISOString(),
          allDay: t.dueMin === null,
          offsetMin: 0,
          kind: 'task',
          overdue: true,
          refId: t.id,
          day: t.dueDay,
        });
      }
    }
  }

  // Several offsets can collapse to one time when quiet hours end.
  const unique = new Map<string, PlannedReminder>();
  for (const p of out) {
    const source = p.kind === 'task' ? 't:' + p.refId : p.id.split('|')[0];
    const key = [source, p.fireAt].join('|');
    const previous = unique.get(key);
    if (!previous || (!p.overdue && p.offsetMin < previous.offsetMin)) unique.set(key, p);
  }
  return [...unique.values()].sort((a, b) => (a.fireAt < b.fireAt ? -1 : a.fireAt > b.fireAt ? 1 : a.id < b.id ? -1 : 1)).slice(0, input.limit ?? MAX_SCHEDULED);
}

/** Vietnamese/English body text: "Bắt đầu lúc 14:00 (còn 30 phút)". */
export function reminderBody(p: PlannedReminder, locale: 'vi' | 'en', tz: string): string {
  if (p.overdue) {
    const d = p.day;
    return locale === 'vi' ? `Quá hạn từ ${d.slice(8)}/${d.slice(5, 7)}` : `Overdue since ${d.slice(8)}/${d.slice(5, 7)}`;
  }
  const w = instantToWall(p.startsAt, tz);
  const hh = `${String(Math.floor(w.minutes / 60)).padStart(2, '0')}:${String(w.minutes % 60).padStart(2, '0')}`;
  const remaining = Math.round((Date.parse(p.startsAt) - Date.parse(p.fireAt)) / 60000);
  if (remaining < 0) {
    const label = p.kind === 'task' ? (locale === 'vi' ? 'Đã đến hạn' : 'Was due') : (locale === 'vi' ? 'Đã bắt đầu' : 'Started');
    return label + ' ' + hh + ' · ' + w.day.slice(8) + '/' + w.day.slice(5, 7);
  }
  const left =
    remaining === 0
      ? locale === 'vi' ? 'đến giờ' : 'now'
      : remaining % 1440 === 0
        ? locale === 'vi' ? `còn ${remaining / 1440} ngày` : `in ${remaining / 1440} d`
        : remaining % 60 === 0
          ? locale === 'vi' ? `còn ${remaining / 60} giờ` : `in ${remaining / 60} h`
          : locale === 'vi' ? `còn ${remaining} phút` : `in ${remaining} min`;
  const kind = p.kind === 'task' ? (locale === 'vi' ? 'Hạn' : 'Due') : locale === 'vi' ? 'Bắt đầu' : 'Starts';
  return p.allDay ? `${kind} ${w.day.slice(8)}/${w.day.slice(5, 7)} (${left})` : `${kind} ${hh} (${left})`;
}
