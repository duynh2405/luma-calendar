/**
 * Turn stored events into displayable instances for a date range:
 * non-recurring events, overrides, and generated occurrences of series.
 */
import { eventDayRange } from '../layout/layout';
import type { AllDayEvent, CalendarEvent, ID, TimedEvent } from '../model/types';
import { addDays, type DayKey, diffDays } from '../time/days';
import { instantToWall, wallToInstant } from '../time/zone';
import { occurrenceDays } from './recurrence';

export type EventInstance = CalendarEvent & {
  /** Unique key of this instance (masterId@day for generated occurrences). */
  instanceKey: string;
  /** Record to edit for "all occurrences" (the series master), or the event itself. */
  masterId: ID;
  /** Original occurrence day for generated occurrences, else null. */
  occurrenceDay: DayKey | null;
};

export function asInstance(e: CalendarEvent): EventInstance {
  return { ...e, instanceKey: e.id, masterId: e.recurrenceMasterId ?? e.id, occurrenceDay: e.recurrenceDay ?? null };
}

/** Day key of an event's start in its own zone (the unit recurrence works in). */
export function seriesStartDay(e: CalendarEvent): DayKey {
  return e.allDay ? e.start : instantToWall(e.start, e.timeZone).day;
}

/** Build the occurrence of `master` on `day` (same wall time and duration). */
export function occurrenceOn(master: CalendarEvent, day: DayKey): CalendarEvent {
  return occurrenceBuilder(master)(day);
}

/** The parts every occurrence shares are read from the master once, not once per day. */
function occurrenceBuilder(master: CalendarEvent): (day: DayKey) => CalendarEvent {
  if (master.allDay) {
    const span = diffDays(master.end, master.start);
    return (day) => ({ ...master, start: day, end: addDays(day, span) }) as AllDayEvent;
  }
  const { minutes } = instantToWall(master.start, master.timeZone);
  const length = Date.parse(master.end) - Date.parse(master.start);
  return (day) => {
    const start = wallToInstant(day, minutes, master.timeZone);
    const end = new Date(Date.parse(start) + length).toISOString();
    return { ...master, start, end } as TimedEvent;
  };
}

/**
 * Expand events into instances touching [from, to] (display days in `tz`).
 * Deleted events are expected to be filtered out by the caller.
 */
export function expandEvents(events: CalendarEvent[], from: DayKey, to: DayKey, tz: string): EventInstance[] {
  const out: EventInstance[] = [];
  // A full UTC day on either side covers all IANA offsets. Only nearby
  // appointments need the exact (and more expensive) local-day conversion.
  const earliest = Date.parse(from + 'T00:00:00Z') - 86_400_000;
  const latest = Date.parse(to + 'T00:00:00Z') + 2 * 86_400_000;
  // Live overrides per master: their days replace generated occurrences.
  const overridden = new Map<ID, Set<DayKey>>();
  for (const e of events) {
    if (e.recurrenceMasterId && e.recurrenceDay) {
      let set = overridden.get(e.recurrenceMasterId);
      if (!set) overridden.set(e.recurrenceMasterId, (set = new Set()));
      set.add(e.recurrenceDay);
    }
  }
  for (const e of events) {
    if (!e.recurrence) {
      if (e.allDay ? e.start > to || e.end <= from : Date.parse(e.start) >= latest || Date.parse(e.end) < earliest) continue;
      const r = eventDayRange(e, tz);
      if (r.last >= from && r.first <= to) out.push(asInstance(e));
      continue;
    }
    // Margin: an occurrence that starts before `from` can still overlap it (multi-day / time zone).
    const range = eventDayRange(e, e.timeZone ?? tz);
    const span = Math.max(0, diffDays(range.last, range.first));
    const days = occurrenceDays(seriesStartDay(e), e.recurrence, addDays(from, -span - 1), addDays(to, 1));
    const skip = new Set([...(e.exdates ?? []), ...(overridden.get(e.id) ?? [])]);
    if (!days.length) continue;
    const build = occurrenceBuilder(e);
    for (const day of days) {
      if (skip.has(day)) continue;
      const occ = build(day);
      const r = eventDayRange(occ, tz);
      if (r.last < from || r.first > to) continue;
      // "Done" belongs to one occurrence (its override), never to the whole series.
      // `occ` is a fresh copy of the master, so it is completed in place rather than copied again.
      out.push(Object.assign(occ, { doneAt: null, instanceKey: `${e.id}@${day}`, masterId: e.id, occurrenceDay: day }));
    }
  }
  return out;
}
