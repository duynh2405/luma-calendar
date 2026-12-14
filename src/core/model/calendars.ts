import type { Calendar, CalendarEvent, Task } from './types';

/** Names of the calendar the app creates by itself on first start (see store.init). */
export const AUTO_CALENDAR_NAMES: readonly string[] = ['Lịch của tôi', 'My calendar'];

export interface CalendarDedupe {
  calendars: Calendar[];
  events: CalendarEvent[];
  tasks: Task[];
}

/**
 * Every fresh device creates its own "Lịch của tôi" before the first sync, so signing in on several
 * devices leaves several identical copies. Merge them: keep the oldest (ties: smallest id, so every
 * device picks the same one), move events and tasks onto it, soft-delete the others.
 * Only the auto-created calendar (same name, icon and color) is touched; calendars the user made are left alone.
 * Returns null when there is nothing to merge.
 */
export function planCalendarDedupe(
  calendars: Calendar[],
  events: CalendarEvent[],
  tasks: Task[],
  now: string,
): CalendarDedupe | null {
  const groups = new Map<string, Calendar[]>();
  for (const c of calendars) {
    if (c.autoCreated === false || (c.autoCreated == null && c.sortOrder !== 0) || c.deletedAt || c.archivedAt || !AUTO_CALENDAR_NAMES.includes(c.name)) continue;
    const key = `${c.name}|${c.icon}|${c.color}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  const outCalendars: Calendar[] = [];
  const moved = new Map<string, string>(); // duplicate id -> keeper id
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1));
    const [keeper, ...dupes] = sorted;
    if (group.some((c) => c.isDefault) && !keeper.isDefault) outCalendars.push({ ...keeper, isDefault: true, updatedAt: now });
    for (const d of dupes) {
      moved.set(d.id, keeper.id);
      outCalendars.push({ ...d, mergedIntoId: keeper.id, deletedAt: now, isDefault: false, updatedAt: now });
    }
  }
  // A pull may deliver the parent calendar before its events, even on
  // different launches. Follow only explicit redirects to a live calendar.
  const live = new Set(calendars.filter(c => !c.deletedAt).map(c => c.id));
  const links = new Map(moved);
  for (const c of calendars) if (c.deletedAt && c.mergedIntoId) links.set(c.id, c.mergedIntoId);
  for (const [id, first] of links) {
    const seen = new Set([id]);
    let target = first;
    while (links.has(target) && !seen.has(target)) {
      seen.add(target);
      target = links.get(target)!;
    }
    if (live.has(target) && !seen.has(target)) moved.set(id, target);
  }
  if (!moved.size) return null;
  const outEvents = events
    .filter((e) => !e.deletedAt && moved.has(e.calendarId))
    .map((e) => ({ ...e, calendarId: moved.get(e.calendarId)!, updatedAt: now }) as CalendarEvent);
  const outTasks = tasks
    .filter((t) => !t.deletedAt && t.calendarId !== null && moved.has(t.calendarId))
    .map((t) => ({ ...t, calendarId: moved.get(t.calendarId!)!, updatedAt: now }));
  if (!outCalendars.length && !outEvents.length && !outTasks.length) return null;
  return { calendars: outCalendars, events: outEvents, tasks: outTasks };
}
