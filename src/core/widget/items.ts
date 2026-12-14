/**
 * What the home-screen widget shows: events and open tasks of the next days, in time order.
 * Dates are written out ("T4 16/12"), never "today", because the widget redraws without the app
 * and hides past items by itself using `until`.
 */
import type { CalendarEvent, ID, Task } from '../model/types';
import { expandEvents } from '../recurrence/expand';
import { addDays, type DayKey, parseDayKey, weekday } from '../time/days';
import { formatMinutes, instantToWall, wallToInstant } from '../time/zone';

export interface WidgetItem {
  title: string;
  /** "T4 16/12 · 09:00" */
  when: string;
  color: string;
  /** Hidden after this instant (ms). */
  until: number;
  url: string;
}

const WEEKDAYS = { vi: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
export const WIDGET_DAYS = 14;
const MAX_ITEMS = 30;

export const eventLink = (instanceKey: string, day: DayKey) => `lumacalendar://calendar?event=${encodeURIComponent(instanceKey)}&day=${day}`;
export const taskLink = (id: ID) => `lumacalendar://calendar?task=${id}`;

export function widgetItems(input: {
  events: CalendarEvent[];
  tasks: Task[];
  tz: string;
  nowMs: number;
  locale: 'vi' | 'en';
  timeFormat: '24h' | '12h';
  colorOf: (item: CalendarEvent | Task) => string;
}): WidgetItem[] {
  const { tz, nowMs } = input;
  const today = instantToWall(nowMs, tz).day;
  const last = addDays(today, WIDGET_DAYS);
  const label = (day: DayKey, min: number | null) => {
    const { m, d } = parseDayKey(day);
    return `${WEEKDAYS[input.locale][weekday(day)]} ${d}/${m}${min === null ? '' : ` · ${formatMinutes(min, input.timeFormat)}`}`;
  };
  const rows: (WidgetItem & { sort: string })[] = [];
  const add = (day: DayKey, min: number | null, item: Omit<WidgetItem, 'when'>) =>
    rows.push({ ...item, when: label(day, min), sort: `${day}${String(min ?? 0).padStart(4, '0')}` });

  for (const e of expandEvents(input.events.filter((x) => !x.deletedAt), today, last, tz)) {
    if (e.doneAt) continue;
    const start = e.allDay ? { day: e.start, minutes: null } : instantToWall(e.start, tz);
    const until = Date.parse(e.allDay ? wallToInstant(e.end, 0, tz) : e.end);
    if (until <= nowMs) continue;
    add(start.day, start.minutes, { title: e.title, color: input.colorOf(e), until, url: eventLink(e.instanceKey, start.day) });
  }
  for (const t of input.tasks) {
    if (t.deletedAt || t.parentId || !t.dueDay || t.dueDay < today || t.dueDay > last || t.status === 'done' || t.status === 'cancelled') continue;
    // A task stays on the widget for its whole due day.
    add(t.dueDay, t.dueMin, { title: t.title, color: input.colorOf(t), until: Date.parse(wallToInstant(addDays(t.dueDay, 1), 0, tz)), url: taskLink(t.id) });
  }
  return rows
    .sort((a, b) => (a.sort < b.sort ? -1 : a.sort > b.sort ? 1 : 0))
    .slice(0, MAX_ITEMS)
    .map(({ sort: _sort, ...item }) => item);
}
