import { describe, expect, it } from 'vitest';

import type { CalendarEvent, Task } from '../model/types';
import { planDigest } from './digest';

const TZ = 'Asia/Ho_Chi_Minh';
const base = { calendarId: 'c', description: '', location: '', color: null, createdAt: '', updatedAt: '', deletedAt: null };
const now = Date.parse('2026-11-26T23:00:00.000Z'); // 27/11 06:00 local
const ev = (o: Partial<CalendarEvent>): CalendarEvent =>
  ({ ...base, id: 'e', title: 'Họp', allDay: false, start: '2026-11-27T07:00:00.000Z', end: '2026-11-27T08:00:00.000Z', timeZone: TZ, ...o }) as CalendarEvent;
const task = (o: Partial<Task>): Task => ({ ...base, id: 't', title: 'Báo giá', status: 'todo', dueDay: '2026-11-27', dueMin: null, ...o }) as Task;
const plan = (events: CalendarEvent[], tasks: Task[], o: Partial<Parameters<typeof planDigest>[0]> = {}) =>
  planDigest({ events, tasks, tz: TZ, nowMs: now, atMin: 7 * 60, locale: 'vi', ...o });

describe('planDigest', () => {
  it('is off without a time and silent on empty days', () => {
    expect(plan([ev({})], [], { atMin: null })).toEqual([]);
    expect(plan([], [])).toEqual([]);
    expect(plan([ev({})], []).map((d) => d.id)).toEqual(['d:2026-11-27']);
  });

  it('lists timed items in order, then untimed ones', () => {
    const [d] = plan(
      [ev({}), ev({ id: 'a', title: 'Hội chợ', allDay: true, start: '2026-11-26', end: '2026-11-28', timeZone: null } as never)],
      [task({ dueMin: 9 * 60 + 5 })],
    );
    expect(d.fireAt).toBe('2026-11-27T00:00:00.000Z');
    expect(d.title).toBe('Hôm nay: 2 lịch, 1 việc');
    expect(d.text).toBe('09:05 Báo giá\n14:00 Họp\nHội chợ');
  });

  it('skips done, cancelled and deleted items', () => {
    expect(
      plan([ev({ doneAt: 'x' }), ev({ id: 'b', deletedAt: 'x' })], [task({ status: 'done' }), task({ status: 'cancelled' }), task({ deletedAt: 'x' })]),
    ).toEqual([]);
  });

  it('moves to tomorrow once the time has passed', () => {
    const daily = ev({ recurrence: { freq: 'daily', interval: 1 } } as never);
    const days = plan([daily], [], { nowMs: Date.parse('2026-11-27T00:00:00.000Z') }).map((d) => d.day);
    expect(days[0]).toBe('2026-11-28');
    expect(days).toHaveLength(7);
  });

  it('an event ending at midnight is not listed on the next day', () => {
    const e = ev({ start: '2026-11-27T15:00:00.000Z', end: '2026-11-27T17:00:00.000Z' });
    expect(plan([e], []).map((d) => d.day)).toEqual(['2026-11-27']);
  });

  it('counts overdue tasks but stops after a week with nothing else', () => {
    const days = plan([], [task({ dueDay: '2026-11-22' })]).map((d) => [d.day, d.title]);
    expect(days[0]).toEqual(['2026-11-27', 'Hôm nay: 1 quá hạn']);
    expect(days.at(-1)![0]).toBe('2026-11-29');
    expect(plan([ev({})], [task({ dueDay: '2026-01-01' })])[0].title).toBe('Hôm nay: 1 lịch, 1 quá hạn');
  });

  it('shortens a long day', () => {
    const tasks = Array.from({ length: 6 }, (_, i) => task({ id: `t${i}`, title: `V${i}` }));
    expect(plan([], tasks)[0].text).toBe('V0\nV1\nV2\nV3\nvà 2 mục khác');
  });
});
