/**
 * ICS (RFC 5545) writer: Luma events → .ics text that Google, Apple and Outlook can import.
 * Lunar rules have no RRULE equivalent, so those series are written out one event per occurrence
 * up to `lunarUntil`. Tasks are not exported (the big calendar apps ignore VTODO).
 */
import type { CalendarEvent } from '../model/types';
import { expandEvents, occurrenceOn, seriesStartDay } from '../recurrence/expand';
import { occurrenceDays, type Recurrence } from '../recurrence/recurrence';
import { addDays, type DayKey, daysInMonth, parseDayKey, weekday } from '../time/days';
import { instantToWall, wallToInstant, zoneOffsetMinutes } from '../time/zone';

const DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const FREQ = { daily: 'DAILY', weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' } as const;

const pad = (n: number, len = 2) => String(n).padStart(len, '0');
const compactDay = (d: DayKey) => d.replace(/-/g, '');
const utc = (iso: string) => new Date(Date.parse(iso)).toISOString().replace(/[-:]|\.\d{3}/g, '');
const escapeText = (s: string) => s.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/([,;])/g, '\\$1');

/** Lines longer than 75 bytes continue on the next line after a space; characters are never split. */
function fold(line: string): string {
  let out = '';
  let bytes = 0;
  for (const c of line) {
    const code = c.codePointAt(0)!;
    const n = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + n > 74) {
      out += '\r\n ';
      bytes = 1;
    }
    out += c;
    bytes += n;
  }
  return out;
}

function local(iso: string, tz: string): string {
  const w = instantToWall(iso, tz);
  return `${compactDay(w.day)}T${pad(Math.floor(w.minutes / 60))}${pad(w.minutes % 60)}00`;
}

function rrule(r: Recurrence, start: DayKey, tz: string | null): string {
  const parts = [`FREQ=${FREQ[r.freq as keyof typeof FREQ]}`];
  if (r.interval > 1) parts.push(`INTERVAL=${r.interval}`);
  if (r.freq === 'weekly') parts.push(`BYDAY=${(r.byWeekday?.length ? r.byWeekday : [weekday(start)]).map((d) => DAY_CODES[d]).join(',')}`);
  if (r.freq === 'monthly' && r.monthlyMode === 'nthWeekday') {
    const { y, m, d } = parseDayKey(start);
    const last = d + 7 > daysInMonth(y, m);
    parts.push(`BYDAY=${last ? -1 : Math.ceil(d / 7)}${DAY_CODES[weekday(start)]}`);
  }
  if (r.count) parts.push(`COUNT=${r.count}`);
  // UNTIL of a timed series is a UTC instant: the last minute of that day where the event lives.
  else if (r.until) parts.push(`UNTIL=${tz ? utc(wallToInstant(r.until, 1439, tz)) : compactDay(r.until)}`);
  return parts.join(';');
}

/** Definition of a zone without daylight saving; other zones rely on their standard (IANA) name. */
function timezoneBlock(tz: string, nowMs: number): string[] {
  const year = new Date(nowMs).getUTCFullYear();
  const offset = zoneOffsetMinutes(Date.UTC(year, 0, 1), tz);
  if (offset !== zoneOffsetMinutes(Date.UTC(year, 6, 1), tz)) return [];
  const abs = Math.abs(offset);
  const text = `${offset < 0 ? '-' : '+'}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`;
  return [
    'BEGIN:VTIMEZONE', `TZID:${tz}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000',
    `TZOFFSETFROM:${text}`, `TZOFFSETTO:${text}`, 'END:STANDARD', 'END:VTIMEZONE',
  ];
}

export function writeIcs(events: CalendarEvent[], opts: { name: string; tz: string; nowMs: number; lunarUntil: DayKey }): string {
  const live = events.filter((e) => !e.deletedAt);
  const byId = new Map(live.map((e) => [e.id, e]));
  const stamp = utc(new Date(opts.nowMs).toISOString());
  const zones = new Set<string>();
  const body: string[] = [];

  const isLunar = (e: CalendarEvent | undefined) => !!e?.recurrence && (e.recurrence.freq === 'lunarMonthly' || e.recurrence.freq === 'lunarYearly');

  function write(e: CalendarEvent, uid: string, extra: string[], zoned: boolean) {
    const when = (prop: string, value: string) => {
      if (e.allDay) return `${prop};VALUE=DATE:${compactDay(value)}`;
      if (!zoned) return `${prop}:${utc(value)}`;
      zones.add(e.timeZone);
      return `${prop};TZID=${e.timeZone}:${local(value, e.timeZone)}`;
    };
    body.push('BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${stamp}`, `LAST-MODIFIED:${utc(e.updatedAt)}`, when('DTSTART', e.start), when('DTEND', e.end));
    body.push(`SUMMARY:${escapeText(e.title)}`);
    if (e.description) body.push(`DESCRIPTION:${escapeText(e.description)}`);
    if (e.location) body.push(`LOCATION:${escapeText(e.location)}`);
    body.push(...extra);
    for (const min of e.reminders ?? []) {
      body.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(e.title)}`, `TRIGGER:${min ? `-PT${min}M` : 'PT0M'}`, 'END:VALARM');
    }
    body.push('END:VEVENT');
  }

  /** The original start of an occurrence, as EXDATE and RECURRENCE-ID need it. */
  function occurrence(prop: string, master: CalendarEvent, day: DayKey): string {
    const o = occurrenceOn(master, day);
    return o.allDay ? `${prop};VALUE=DATE:${compactDay(o.start)}` : `${prop};TZID=${o.timeZone}:${local(o.start, o.timeZone)}`;
  }

  for (const e of live) {
    const master = e.recurrenceMasterId ? byId.get(e.recurrenceMasterId) : undefined;
    if (isLunar(e)) {
      const family = live.filter((x) => x === e || x.recurrenceMasterId === e.id);
      for (const o of expandEvents(family, addDays(seriesStartDay(e), -1), opts.lunarUntil, opts.tz)) {
        write(o, `${e.id}-${o.occurrenceDay ?? o.id}`, [], false);
      }
    } else if (master?.recurrence && e.recurrenceDay) {
      if (!isLunar(master)) write(e, master.id, [occurrence('RECURRENCE-ID', master, e.recurrenceDay)], true);
    } else if (e.recurrence) {
      const start = seriesStartDay(e);
      // Other calendars count DTSTART as an occurrence; a weekly series may start on a weekday it does not repeat on.
      const first = occurrenceDays(start, e.recurrence, start, addDays(start, 7 * e.recurrence.interval + 7))[0];
      if (e.recurrence.freq === 'weekly' && !first) continue;
      const extra = [`RRULE:${rrule(e.recurrence, start, e.allDay ? null : e.timeZone)}`];
      for (const day of e.exdates ?? []) extra.push(occurrence('EXDATE', e, day));
      write(e.recurrence.freq === 'weekly' ? occurrenceOn(e, first) : e, e.id, extra, true);
    } else write(e, e.id, [], false);
  }

  return (
    [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Luma Calendar//VI', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escapeText(opts.name)}`,
      ...[...zones].flatMap((z) => timezoneBlock(z, opts.nowMs)),
      ...body,
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
}
