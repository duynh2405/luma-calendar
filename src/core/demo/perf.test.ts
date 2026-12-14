/**
 * Speed of the core functions with a large data set. In a normal `npm test` each case runs once
 * against a very generous limit (catches only a real regression). For numbers:
 *   $env:LUMA_PERF='1'; npx vitest run src/core/demo/perf.test.ts
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { listConflicts, conflictsOf } from '../layout/conflicts';
import { groupCalendarDays, layoutDay, layoutSpanRow, timedSegments } from '../layout/layout';
import { layoutTimeline } from '../layout/timeline';
import type { TimedEvent } from '../model/types';
import { expandEvents } from '../recurrence/expand';
import { planDigest } from '../reminders/digest';
import { planReminders } from '../reminders/reminders';
import { bucketTasks } from '../tasks/tasks';
import { matchesQuery } from '../text/normalize';
import { addDays, monthGridDays, rangeDays } from '../time/days';
import { widgetItems } from '../widget/items';
import { buildBigBackup } from './big';

const TODAY = '2026-12-14';
/** Wide on purpose: a slow or busy machine must not fail the suite. */
const LIMIT_MS = 3000;
const RUNS = process.env.LUMA_PERF ? 9 : 1;

describe('speed with 5000 events, 500 series, 1000 tasks', () => {
  const data = buildBigBackup(TODAY);
  const { events, settings } = data;
  const tasks = data.tasks!;
  const tz = settings.timeZone;
  const grid = monthGridDays(TODAY, 1);
  const week = rangeDays('2026-12-14', 7);
  const nowMs = Date.parse(TODAY + 'T01:00:00Z');
  const month = () => expandEvents(events, grid[0], grid[41], tz);

  const measure = (label: string, fn: () => unknown) =>
    it(label, () => {
      const times: number[] = [];
      for (let i = 0; i < RUNS; i++) {
        const start = performance.now();
        fn();
        times.push(performance.now() - start);
      }
      const first = times[0];
      times.sort((a, b) => a - b);
      const median = times[Math.floor(times.length / 2)];
      if (process.env.LUMA_PERF) process.stdout.write(`PERF ${label.padEnd(32)} first ${first.toFixed(1)}  median ${median.toFixed(1)} ms\n`);
      expect(median).toBeLessThan(LIMIT_MS);
    }, 60_000);

  // Writes the same data as a backup file for trying the app by hand (docs/HIEU-NANG.md).
  if (process.env.LUMA_BIG_JSON) writeFileSync(process.env.LUMA_BIG_JSON, JSON.stringify(data));

  measure('expand: month grid', month);
  measure('expand: week', () => expandEvents(events, week[0], week[6], tz));
  measure('expand: 120 days (upcoming)', () => expandEvents(events, TODAY, addDays(TODAY, 120), tz));

  let cached: ReturnType<typeof month> | undefined;
  const instances = () => (cached ??= month());

  measure('view month (6 rows of bars)', () => {
    const items = instances();
    for (let i = 0; i < 6; i++) layoutSpanRow(items, grid.slice(i * 7, i * 7 + 7), tz, true);
  });
  measure('view phone month (group by day)', () => groupCalendarDays(instances(), grid[0], grid[41], tz));
  measure('view week (grid + all-day)', () => {
    const items = expandEvents(events, week[0], week[6], tz);
    const segments = timedSegments(items, week, tz);
    for (const day of week) layoutDay(segments.get(day) ?? []);
    layoutSpanRow(items, week, tz, false);
  });
  measure('view timeline 92 days', () => {
    const days = rangeDays(TODAY, 92);
    layoutTimeline(expandEvents(events, days[0], days[91], tz), data.calendars, days, tz, 5);
  });
  measure('conflicts next 30 days', () => listConflicts(expandEvents(events, TODAY, addDays(TODAY, 30), tz), nowMs));
  measure('conflicts of one weekly draft', () => {
    const probe = { ...(events.find((e) => !e.allDay) as TimedEvent), id: 'probe', recurrence: { freq: 'weekly' as const, interval: 1 } };
    conflictsOf(probe, events, { from: TODAY, to: TODAY }, tz, {});
  });
  measure('search: one keystroke', () => {
    let n = 0;
    for (const e of events) if (matchesQuery(`${e.title} ${e.location} ${e.description} Công việc`, 'hop nhom')) n++;
    for (const t of tasks) if (matchesQuery(`${t.title} ${t.notes} ${t.tags.join(' ')} Công việc`, 'hop nhom')) n++;
    expect(n).toBeGreaterThan(0);
  });
  measure('reminders', () => planReminders({ events, tasks, tz, nowMs }));
  measure('morning digest', () => planDigest({ events, tasks, tz, nowMs, atMin: 420, locale: 'vi' }));
  measure('widget items', () => widgetItems({ events, tasks, tz, nowMs, locale: 'vi', timeFormat: '24h', colorOf: () => '#000' }));
  measure('task buckets', () => bucketTasks(tasks, TODAY));
});
