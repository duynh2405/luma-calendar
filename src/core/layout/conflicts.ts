/** Overlapping appointments: for the event being edited, and across the coming weeks. */
import type { CalendarEvent } from '../model/types';
import { expandEvents, type EventInstance } from '../recurrence/expand';
import { addDays, type DayKey } from '../time/days';

/** All-day, finished and cancelled items never block a time slot. */
const blocks = (e: EventInstance) => !e.allDay && !e.doneAt;

export interface Conflict {
  a: EventInstance;
  b: EventInstance;
}

/** Every overlapping pair, in time order. An event is never compared with its own series. */
export function listConflicts(instances: EventInstance[], fromMs = -Infinity): Conflict[] {
  const list = instances
    .filter((e) => blocks(e) && Date.parse(e.end) > fromMs)
    .map((e) => ({ e, s: Date.parse(e.start), end: Date.parse(e.end) }))
    .sort((x, y) => x.s - y.s);
  const out: Conflict[] = [];
  let active: typeof list = [];
  for (const cur of list) {
    active = active.filter((p) => p.end > cur.s);
    for (const p of active) if (p.e.masterId !== cur.e.masterId) out.push({ a: p.e, b: cur.e });
    active.push(cur);
  }
  return out;
}

/** Conflicts of an event being edited. A repeating event is checked for `horizon` days from its start. */
export function conflictsOf(
  probe: CalendarEvent,
  events: CalendarEvent[],
  range: { from: DayKey; to: DayKey },
  tz: string,
  exclude: { id?: string; instanceKey?: string },
  horizon = 60,
): EventInstance[] {
  if (probe.allDay) return [];
  const to = probe.recurrence ? addDays(range.from, horizon) : range.to;
  if (to < range.from) return [];
  const others = expandEvents(events, range.from, to, tz).filter(
    (e) => blocks(e) && e.masterId !== exclude.id && e.instanceKey !== exclude.instanceKey,
  );
  const seen = new Set<string>();
  for (const mine of expandEvents([probe], range.from, to, tz)) {
    const s = Date.parse(mine.start);
    const end = Date.parse(mine.end);
    for (const o of others) if (Date.parse(o.start) < end && Date.parse(o.end) > s) seen.add(o.instanceKey);
  }
  return others.filter((o) => seen.has(o.instanceKey)).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}
