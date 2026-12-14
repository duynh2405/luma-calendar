import { expect, it } from 'vitest';
import { groupCalendarDays } from '../layout/layout';
import { expandEvents } from '../recurrence/expand';
import { planReminders } from '../reminders/reminders';
import { bucketTasks } from '../tasks/tasks';
import { addDays } from '../time/days';
import { buildDemoBackup } from './demo';

it('measures a month with 5000 tasks, 5000 appointments and 100 weekly series', () => {
  const day = '2026-12-12';
  const demo = buildDemoBackup(day);
  const tz = demo.settings.timeZone;
  const tasks = Array.from({ length: 5000 }, (_, i) => ({
    ...demo.tasks![0], id: 'task' + i, dueDay: addDays(day, i % 365 - 180),
  }));
  const events = Array.from({ length: 5000 }, (_, i) => {
    const d = addDays(day, i % 365 - 180);
    return { ...demo.events[0], id: 'event' + i, start: d + 'T03:00:00.000Z', end: d + 'T04:00:00.000Z' };
  });
  for (let i = 0; i < 100; i++) events.push({ ...demo.events[5], id: 'series' + i });
  const measure = (label: string, fn: () => number) => {
    const expected = fn();
    expect(expected).toBeGreaterThan(0);
    const times = Array.from({ length: process.env.LUMA_PERF ? 9 : 1 }, () => {
      const start = performance.now();
      const result = fn();
      const elapsed = performance.now() - start;
      expect(result).toBe(expected);
      return elapsed;
    }).sort((a, b) => a - b);
    if (process.env.LUMA_PERF) console.log(label, expected, 'median ms', times[4].toFixed(2), 'max', times[8].toFixed(2));
    return expected;
  };
  expect(measure('month', () => {
    const items = expandEvents(events, '2026-11-30', '2027-01-10', tz);
    const groups = groupCalendarDays(items, '2026-11-30', '2027-01-10', tz);
    return groups.size;
  })).toBe(42);
  expect(measure('tasks', () => bucketTasks(tasks, day).today.length)).toBe(14);
  expect(measure('reminders', () => planReminders({ events, tasks, tz, nowMs: Date.parse(day + 'T00:00:00Z') }).length)).toBe(60);
}, 30000);
