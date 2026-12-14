import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../model/types';
import { expandEvents } from '../recurrence/expand';
import { parseIcs } from './parse';
import { writeIcs } from './write';

const TZ = 'Asia/Ho_Chi_Minh';
const opts = { name: 'Công việc', tz: TZ, nowMs: Date.parse('2026-12-14T00:00:00Z'), lunarUntil: '2028-12-31' };
const ev = (o: object) =>
  ({
    id: 'a', calendarId: 'c', title: 'Họp', description: '', location: '', color: null, allDay: false,
    start: '2026-12-15T02:00:00.000Z', end: '2026-12-15T03:00:00.000Z', timeZone: TZ,
    createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z', deletedAt: null, ...o,
  }) as CalendarEvent;
const back = (events: CalendarEvent[]) => parseIcs(writeIcs(events, opts), { calendarId: 'c', defaultTz: TZ });
/** What a calendar shows for a year, to compare before and after a round trip. */
const shown = (events: CalendarEvent[]) =>
  expandEvents(events, '2026-12-01', '2027-12-31', TZ).map((e) => `${e.start}|${e.end}|${e.title}`).sort();

describe('writeIcs', () => {
  it('keeps text, reminders and times through a round trip', () => {
    const e = ev({ title: 'Họp; duyệt, "báo giá" \\ lần 2', description: 'Dòng 1\nDòng 2 '.repeat(20).trim(), location: 'Phòng 2, tầng 3', reminders: [0, 30] });
    const r = back([e]);
    expect(r.calendarName).toBe('Công việc');
    expect(r.events[0]).toMatchObject({ title: e.title, description: e.description, location: e.location, reminders: [0, 30], start: e.start, end: e.end });
  });

  it('never writes a line over 75 bytes', () => {
    const text = writeIcs([ev({ title: 'Đám cưới ở Đà Nẵng 🎉 '.repeat(8).trim() })], opts);
    for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });

  it.each([
    ['daily', { freq: 'daily', interval: 3, count: 5 }],
    ['weekly', { freq: 'weekly', interval: 2, byWeekday: [2, 4] }],
    ['until', { freq: 'weekly', interval: 1, until: '2027-02-02' }],
    ['monthly', { freq: 'monthly', interval: 1 }],
    ['nth weekday', { freq: 'monthly', interval: 1, monthlyMode: 'nthWeekday' }],
    ['yearly', { freq: 'yearly', interval: 1 }],
  ])('repeats the same days: %s', (_n, recurrence) => {
    const timed = ev({ recurrence });
    const allDay = ev({ id: 'b', allDay: true, start: '2026-12-29', end: '2026-12-31', timeZone: null, recurrence });
    expect(shown(back([timed, allDay]).events)).toEqual(shown([timed, allDay]));
  });

  it('keeps removed and modified occurrences', () => {
    const master = ev({ recurrence: { freq: 'weekly', interval: 1, count: 4 }, exdates: ['2026-12-22'] });
    const moved = ev({ id: 'o', title: 'Họp dời', recurrenceMasterId: 'a', recurrenceDay: '2026-12-29', start: '2026-12-30T05:00:00.000Z', end: '2026-12-30T06:00:00.000Z' });
    const list = shown(back([master, moved]).events);
    expect(list).toHaveLength(3);
    expect(list).toEqual(shown([master, moved]));
  });

  // Other calendars always count DTSTART as an occurrence, so it must be one Luma shows.
  it.each([
    ['later the same week', [4], '20261217'],
    ['only earlier weekdays', [1], '20261228'],
  ])('starts a weekly series on its first real day: %s', (_n, byWeekday, first) => {
    const recurrence = { freq: 'weekly', interval: 2, byWeekday, count: 3 };
    const timed = ev({ recurrence });
    const allDay = ev({ id: 'b', allDay: true, start: '2026-12-15', end: '2026-12-16', timeZone: null, recurrence });
    const text = writeIcs([timed, allDay], opts);
    expect(text).toContain(`DTSTART;TZID=${TZ}:${first}T090000`);
    expect(text).toContain(`DTSTART;VALUE=DATE:${first}`);
    expect(shown(back([timed, allDay]).events)).toEqual(shown([timed, allDay]));
  });

  it('writes lunar series as separate events', () => {
    const gio = ev({ allDay: true, start: '2026-12-25', end: '2026-12-26', timeZone: null, recurrence: { freq: 'lunarYearly', interval: 1 } });
    const r = back([gio]);
    expect(r.stats.recurring).toBe(0);
    expect(shown(r.events)).toEqual(shown([gio]));
    expect(shown(r.events).length).toBe(2);
  });

  it('skips deleted events and defines the zone used by series', () => {
    expect(back([ev({ deletedAt: 'x' })]).events).toEqual([]);
    expect(writeIcs([ev({ recurrence: { freq: 'daily', interval: 1 } })], opts)).toContain('TZOFFSETTO:+0700');
  });
});
