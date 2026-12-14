import { describe, expect, it } from 'vitest';

import { planCalendarDedupe } from './calendars';
import type { Calendar, CalendarEvent, Task } from './types';

const NOW = '2026-12-12T05:00:00.000Z';
const cal = (id: string, createdAt: string, extra: Partial<Calendar> = {}): Calendar => ({
  id, createdAt, updatedAt: createdAt, deletedAt: null, name: 'Lịch của tôi', color: '#3B5BDB', icon: 'calendar',
  sortOrder: 0, visible: true, isDefault: false, archivedAt: null, ...extra,
});
const ev = (id: string, calendarId: string, extra: Partial<CalendarEvent> = {}) =>
  ({ id, calendarId, title: id, deletedAt: null, updatedAt: 'x', allDay: true, start: '2026-12-12', end: '2026-12-13', timeZone: null, ...extra }) as CalendarEvent;
const task = (id: string, calendarId: string | null) => ({ id, calendarId, deletedAt: null, updatedAt: 'x' }) as Task;

describe('planCalendarDedupe', () => {
  it('merges three auto-created calendars into the oldest and moves their items', () => {
    const a = cal('c-b', '2026-11-27T01:00:00Z');
    const b = cal('c-a', '2026-12-01T01:00:00Z', { isDefault: true });
    const c = cal('c-c', '2026-12-05T01:00:00Z');
    const plan = planCalendarDedupe([b, c, a], [ev('e1', 'c-a'), ev('e2', 'c-c'), ev('e3', 'c-b'), ev('gone', 'c-c', { deletedAt: 'd' })], [task('t1', 'c-c'), task('t2', null)], NOW)!;
    const byId = Object.fromEntries(plan.calendars.map((x) => [x.id, x]));
    expect(byId['c-b']).toMatchObject({ isDefault: true }); // keeper (oldest) inherits default
    expect(byId['c-a']).toMatchObject({ deletedAt: NOW, isDefault: false });
    expect(byId['c-c']).toMatchObject({ deletedAt: NOW });
    expect(plan.events.map((e) => [e.id, e.calendarId]).sort()).toEqual([['e1', 'c-b'], ['e2', 'c-b']]);
    expect(plan.tasks.map((t) => [t.id, t.calendarId])).toEqual([['t1', 'c-b']]);
  });
  it('is stable: the keeper is the same whatever the input order, ties broken by id', () => {
    const x = cal('b', '2026-12-01T00:00:00Z');
    const y = cal('a', '2026-12-01T00:00:00Z');
    const p1 = planCalendarDedupe([x, y], [ev('e', 'b')], [], NOW)!;
    const p2 = planCalendarDedupe([y, x], [ev('e', 'b')], [], NOW)!;
    expect(p1.events[0].calendarId).toBe('a');
    expect(p2.events[0].calendarId).toBe('a');
  });
  it('leaves user-made, renamed, archived or deleted calendars alone and returns null when nothing to merge', () => {
    const own = cal('k', '2026-11-01T00:00:00Z');
    expect(planCalendarDedupe([own, cal('n', '2026-11-02T00:00:00Z', { name: 'Công việc' }), cal('m', '2026-11-03T00:00:00Z', { name: 'Công việc' })], [], [], NOW)).toBeNull();
    expect(planCalendarDedupe([own, cal('o', '2026-11-02T00:00:00Z', { deletedAt: 'd' }), cal('p', '2026-11-02T00:00:00Z', { archivedAt: 'a' })], [], [], NOW)).toBeNull();
    expect(planCalendarDedupe([own, cal('q', '2026-11-02T00:00:00Z', { color: '#E03131' })], [], [], NOW)).toBeNull();
  });
});

it('protects a manually created calendar even with matching defaults', () => {
  expect(planCalendarDedupe([cal('a', NOW), cal('b', NOW, { autoCreated: false })], [], [], NOW)).toBeNull();
});

it('repairs late pages through chained merges but never revives intentionally deleted calendars', () => {
  const calendars = [cal('a', NOW), cal('b', NOW, { deletedAt: NOW, mergedIntoId: 'a' }),
    cal('c', NOW, { deletedAt: NOW, mergedIntoId: 'b' }), cal('d', NOW, { deletedAt: NOW })];
  const plan = planCalendarDedupe(calendars, [ev('late', 'c'), ev('hidden', 'd')], [task('t', 'b')], NOW)!;
  expect(plan.events.map(e => [e.id, e.calendarId])).toEqual([['late', 'a']]);
  expect(plan.tasks[0].calendarId).toBe('a');
  expect(planCalendarDedupe(calendars, plan.events, plan.tasks, NOW)).toBeNull();
});
