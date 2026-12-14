import { describe, expect, it } from 'vitest';

import type { CalendarEvent } from '../model/types';
import { expandEvents } from '../recurrence/expand';
import { conflictsOf, listConflicts } from './conflicts';

const TZ = 'Asia/Ho_Chi_Minh';
const ev = (id: string, start: string, end: string, o: object = {}) =>
  ({ id, title: id, calendarId: 'c', allDay: false, start: `${start}:00.000Z`, end: `${end}:00.000Z`, timeZone: TZ, ...o }) as CalendarEvent;
const pairs = (list: CalendarEvent[]) => listConflicts(expandEvents(list, '2026-12-01', '2026-12-31', TZ)).map((c) => `${c.a.id}-${c.b.id}`);

describe('conflicts', () => {
  it('finds overlaps but not back-to-back, all-day or finished ones', () => {
    const a = ev('a', '2026-12-10T01:00', '2026-12-10T05:00');
    expect(pairs([a, ev('b', '2026-12-10T02:00', '2026-12-10T03:00'), ev('c', '2026-12-10T04:00', '2026-12-10T06:00')])).toEqual(['a-b', 'a-c']);
    expect(pairs([a, ev('b', '2026-12-10T05:00', '2026-12-10T06:00')])).toEqual([]);
    expect(pairs([a, ev('b', '2026-12-10T02:00', '2026-12-10T03:00', { doneAt: 'x' })])).toEqual([]);
    expect(pairs([a, { ...a, id: 'd', allDay: true, start: '2026-12-10', end: '2026-12-11', timeZone: null } as CalendarEvent])).toEqual([]);
  });

  it('a repeating draft is checked against later weeks', () => {
    const probe = ev('p', '2026-12-01T01:00', '2026-12-01T02:00', { recurrence: { freq: 'weekly', interval: 1 } });
    const later = ev('x', '2026-12-15T01:30', '2026-12-15T03:00');
    const range = { from: '2026-12-01', to: '2026-12-01' };
    expect(conflictsOf(probe, [later, probe], range, TZ, { id: 'p' }).map((e) => e.id)).toEqual(['x']);
    expect(conflictsOf({ ...probe, recurrence: null }, [later], range, TZ, {})).toEqual([]);
  });
});
