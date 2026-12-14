import { describe, expect, it } from 'vitest';

import type { CalendarEvent, Task } from '../model/types';
import { missedAllOffsets, planReminders, reminderBody, shiftOutOfQuiet } from './reminders';

const TZ = 'Asia/Ho_Chi_Minh';
const base = { calendarId: 'c', description: '', location: '', color: null, createdAt: '', updatedAt: '', deletedAt: null };
const now = Date.parse('2026-11-27T01:00:00.000Z'); // 08:00 local

const ev = (o: Partial<CalendarEvent> & { id: string }): CalendarEvent =>
  ({ ...base, title: 'Họp', allDay: false, start: '2026-11-27T07:00:00.000Z', end: '2026-11-27T08:00:00.000Z', timeZone: TZ, ...o }) as CalendarEvent;

describe('planReminders', () => {
  it('fires before start, skips past, done and deleted', () => {
    const list = planReminders({
      events: [
        ev({ id: 'a', reminders: [30, 0] }),
        ev({ id: 'past', reminders: [10], start: '2026-11-27T00:00:00.000Z', end: '2026-11-27T00:30:00.000Z' }),
        ev({ id: 'done', reminders: [10], doneAt: '2026-11-27T00:00:00.000Z' }),
        ev({ id: 'del', reminders: [10], deletedAt: '2026-11-26T00:00:00.000Z' }),
        ev({ id: 'none' }),
      ],
      tasks: [],
      tz: TZ,
      nowMs: now,
    });
    expect(list.map((r) => [r.refId, r.offsetMin, r.fireAt])).toEqual([
      ['a', 30, '2026-11-27T06:30:00.000Z'],
      ['a', 0, '2026-11-27T07:00:00.000Z'],
    ]);
  });

  it('all-day events and tasks use 09:00 unless the task has a time', () => {
    const task = (o: Partial<Task> & { id: string }): Task =>
      ({ ...base, title: 'Báo giá', notes: '', parentId: null, status: 'todo', priority: 0, startDay: null, dueDay: '2026-11-28', dueMin: null, estimateMin: null, progress: null, checklist: [], tags: [], links: [], recurrence: null, completions: [], completedAt: null, sortOrder: 0, linkedEventId: null, linkRole: null, reminders: [60], ...o }) as Task;
    const list = planReminders({
      events: [ev({ id: 'ad', allDay: true, start: '2026-11-28', end: '2026-11-29', timeZone: null, reminders: [0] } as never)],
      tasks: [task({ id: 't1' }), task({ id: 't2', dueMin: 15 * 60 }), task({ id: 't3', status: 'done' })],
      tz: TZ,
      nowMs: now,
    });
    expect(list.map((r) => [r.refId, r.fireAt])).toEqual([
      ['t1', '2026-11-28T01:00:00.000Z'],
      ['ad', '2026-11-28T02:00:00.000Z'],
      ['t2', '2026-11-28T07:00:00.000Z'],
    ]);
  });

  it('expands recurring events with stable per-occurrence ids and honours the cap', () => {
    const rec = ev({ id: 'r', reminders: [10], recurrence: { freq: 'daily', interval: 1 }, start: '2026-11-28T02:00:00.000Z', end: '2026-11-28T03:00:00.000Z' });
    const list = planReminders({ events: [rec], tasks: [], tz: TZ, nowMs: now, limit: 5 });
    expect(list).toHaveLength(5);
    expect(new Set(list.map((r) => r.id)).size).toBe(5);
    expect(planReminders({ events: [rec], tasks: [], tz: TZ, nowMs: now, limit: 5 })[0].id).toBe(list[0].id);
  });

  it('writes a readable body', () => {
    const [r] = planReminders({ events: [ev({ id: 'a', reminders: [30] })], tasks: [], tz: TZ, nowMs: now });
    expect(reminderBody(r, 'vi', TZ)).toBe('Bắt đầu 14:00 (còn 30 phút)');
  });
});

describe('quiet hours', () => {
  const q = { startMin: 22 * 60, endMin: 7 * 60 };
  const at = (iso: string) => Date.parse(iso);
  it('leaves times outside the window alone', () => {
    expect(shiftOutOfQuiet(at('2026-11-27T05:00:00.000Z'), q, TZ)).toBe(at('2026-11-27T05:00:00.000Z')); // 12:00 local
  });
  it('moves late-evening times to next morning', () => {
    // 23:00 local (16:00Z) → 07:00 local next day (00:00Z on 28th)
    expect(shiftOutOfQuiet(at('2026-11-27T16:00:00.000Z'), q, TZ)).toBe(at('2026-11-28T00:00:00.000Z'));
  });
  it('moves early-morning times to the same morning', () => {
    // 03:00 local (20:00Z on 26th) → 07:00 local (00:00Z on 27th)
    expect(shiftOutOfQuiet(at('2026-11-26T20:00:00.000Z'), q, TZ)).toBe(at('2026-11-27T00:00:00.000Z'));
  });
  it('supports a same-day window and "off"', () => {
    const noon = { startMin: 12 * 60, endMin: 13 * 60 };
    expect(shiftOutOfQuiet(at('2026-11-27T05:30:00.000Z'), noon, TZ)).toBe(at('2026-11-27T06:00:00.000Z'));
    expect(shiftOutOfQuiet(at('2026-11-27T16:00:00.000Z'), { startMin: 0, endMin: 0 }, TZ)).toBe(at('2026-11-27T16:00:00.000Z'));
    expect(shiftOutOfQuiet(at('2026-11-27T16:00:00.000Z'), null, TZ)).toBe(at('2026-11-27T16:00:00.000Z'));
  });
  it('planReminders applies it', () => {
    const list = planReminders({ events: [ev({ id: 'n', reminders: [0], start: '2026-11-27T16:30:00.000Z', end: '2026-11-27T17:00:00.000Z' })], tasks: [], tz: TZ, nowMs: now, quiet: q });
    expect(list[0].fireAt).toBe('2026-11-28T00:00:00.000Z');
  });
});

describe('overdue tasks', () => {
  const task = (o: Partial<Task> & { id: string }): Task =>
    ({ ...base, title: 'Nộp báo cáo', status: 'todo', dueDay: '2026-11-25', dueMin: null, reminders: [0], ...o }) as unknown as Task;
  it('nudges at 09:00 each morning for a week after the deadline', () => {
    const list = planReminders({ events: [], tasks: [task({ id: 't' })], tz: TZ, nowMs: now });
    expect(list.every((r) => r.overdue)).toBe(true);
    // now = 27/11 08:00 local → 09:00 on 27, 28, 29, 30/11, 1/12 (last = due 25/11 + 7 = 2/12)…
    expect(list[0].fireAt).toBe('2026-11-27T02:00:00.000Z');
    expect(list.at(-1)!.day).toBe('2026-11-25');
    expect(list.at(-1)!.fireAt).toBe('2026-12-02T02:00:00.000Z');
    expect(list).toHaveLength(6);
  });
  it('ignores done tasks and tasks without reminders; body says overdue', () => {
    expect(planReminders({ events: [], tasks: [task({ id: 'd', status: 'done' }), task({ id: 'n', reminders: [] })], tz: TZ, nowMs: now })).toEqual([]);
    const [r] = planReminders({ events: [], tasks: [task({ id: 't' })], tz: TZ, nowMs: now });
    expect(reminderBody(r, 'vi', TZ)).toBe('Quá hạn từ 25/11');
  });
});

describe('long reminders', () => {
  it('schedules a "10 days before" reminder for an event 35 days away (beyond the 30-day horizon)', () => {
    const tz = 'Asia/Ho_Chi_Minh';
    const nowMs = Date.parse('2026-12-12T03:00:00Z');
    const start = '2027-01-16T03:00:00Z'; // 35 days ahead
    const ev = {
      id: 'e1', createdAt: '', updatedAt: '', deletedAt: null, calendarId: 'c', title: 'Xa', description: '', location: '',
      color: null, allDay: false, start, end: '2027-01-16T04:00:00Z', timeZone: tz, reminders: [10 * 1440],
    } as never;
    const plan = planReminders({ events: [ev], tasks: [], tz, nowMs });
    expect(plan).toHaveLength(1);
    expect(plan[0].fireAt).toBe('2027-01-06T03:00:00.000Z');
  });
});

it('retains a deferred alert across midnight and coalesces offsets ending together', () => {
  const input = {
    events: [ev({ id: 'late', reminders: [0, 30], start: '2026-11-27T16:30:00.000Z', end: '2026-11-27T17:00:00.000Z' })],
    tasks: [], tz: TZ, quiet: { startMin: 1320, endMin: 420 },
  };
  const before = planReminders({ ...input, nowMs: now });
  const after = planReminders({ ...input, nowMs: Date.parse('2026-11-27T19:00:00Z') });
  expect(after).toHaveLength(1);
  expect(after).toEqual(before);
  expect(after[0].fireAt).toBe('2026-11-28T00:00:00.000Z');
  expect(reminderBody(after[0], 'vi', TZ)).toContain('Đã bắt đầu');
  expect(planReminders({ ...input, nowMs: Date.parse(after[0].fireAt) })).toEqual([]);
});

it('does not drop a task notification after its nominal time during quiet hours', () => {
  const tasks = [{ id: 't', dueDay: '2026-11-27', dueMin: 1380, status: 'todo', reminders: [0] } as Task];
  const alerts = planReminders({ events: [], tasks, tz: TZ, nowMs: Date.parse('2026-11-27T19:00:00Z'),
    quiet: { startMin: 1320, endMin: 420 } });
  expect(alerts[0].fireAt).toBe('2026-11-28T00:00:00.000Z');
  expect(alerts[0].overdue).toBeUndefined();
});

it('merges a morning overdue nudge with a delayed task alarm', () => {
  const tasks = [{ id: 'x', status: 'todo', dueDay: '2026-11-27', dueMin: 480, reminders: [30] } as Task];
  const alerts = planReminders({ events: [], tasks, tz: TZ, nowMs: Date.parse('2026-11-27T01:30:00Z'),
    quiet: { startMin: 420, endMin: 600 } });
  expect(alerts.filter(p => p.fireAt === '2026-11-27T03:00:00.000Z')).toHaveLength(1);
});

it('warns only for upcoming events without a remaining alert', () => {
  const start = now + 3600000;
  expect(missedAllOffsets(start, [1440], now, TZ)).toBe(true);
  expect(missedAllOffsets(start, [1440, 0], now, TZ)).toBe(false);
  expect(missedAllOffsets(start, [], now, TZ)).toBe(false);
  expect(missedAllOffsets(now, [1440], now, TZ)).toBe(false);
  expect(missedAllOffsets(start, [120], now, TZ, { startMin: 360, endMin: 510 })).toBe(false);
});
