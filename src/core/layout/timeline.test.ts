import { describe, expect, it } from 'vitest';

import type { Calendar, CalendarEvent, Task } from '../model/types';
import { rangeDays } from '../time/days';
import { dragTask, layoutTimeline, progressMap, taskSpan } from './timeline';

const TZ = 'Asia/Ho_Chi_Minh';
const task = (o: Partial<Task>) => ({ id: 't', title: 'T', status: 'todo', parentId: null, startDay: null, dueDay: null, progress: null, checklist: [], deletedAt: null, ...o }) as Task;
const day = (id: string, calendarId: string, start: string, end: string) => ({ id, calendarId, allDay: true, start, end, timeZone: null }) as CalendarEvent;
const cal = (id: string) => ({ id, name: id }) as Calendar;

describe('timeline', () => {
  it('a task spans start to due; one date is one day; no date is hidden', () => {
    expect(taskSpan(task({ startDay: '2026-12-01', dueDay: '2026-12-05' }))).toEqual({ start: '2026-12-01', end: '2026-12-06' });
    expect(taskSpan(task({ dueDay: '2026-12-05' }))).toEqual({ start: '2026-12-05', end: '2026-12-06' });
    expect(taskSpan(task({ startDay: '2026-12-05' }))).toEqual({ start: '2026-12-05', end: '2026-12-06' });
    expect(taskSpan(task({}))).toBeNull();
  });

  it('groups by calendar, keeps empty ones, stacks overlaps, adds loose tasks last', () => {
    const groups = layoutTimeline(
      [day('a', 'x', '2026-12-01', '2026-12-04'), day('b', 'x', '2026-12-03', '2026-12-05'), day('c', '', '2026-12-02', '2026-12-03')],
      [cal('x'), cal('y')],
      rangeDays('2026-12-01', 14),
      TZ,
    );
    expect(groups.map((g) => [g.calendar?.id ?? null, g.lanes])).toEqual([['x', 2], ['y', 0], [null, 1]]);
  });

  it('keeps room for the titles of short bars', () => {
    const items = [day('a', 'x', '2026-12-01', '2026-12-02'), day('b', 'x', '2026-12-03', '2026-12-04'), day('c', 'x', '2026-12-05', '2026-12-06')];
    const lanes = (cols: number) => layoutTimeline(items, [cal('x')], rangeDays('2026-12-01', 14), TZ, cols)[0].bars.map((b) => b.lane);
    expect(lanes(1)).toEqual([0, 0, 0]);
    expect(lanes(4)).toEqual([0, 1, 0]);
  });

  it('moving shifts both dates, resizing only the deadline, never before the start', () => {
    const t = task({ startDay: '2026-12-01', dueDay: '2026-12-05' });
    expect(dragTask(t, 'move', 2)).toEqual({ startDay: '2026-12-03', dueDay: '2026-12-07' });
    expect(dragTask(t, 'resize', -2)).toEqual({ startDay: '2026-12-01', dueDay: '2026-12-03' });
    expect(dragTask(t, 'resize', -5)).toBeNull();
    expect(dragTask(task({ dueDay: '2026-12-05' }), 'resize', 2)).toEqual({ startDay: '2026-12-05', dueDay: '2026-12-07' });
    expect(dragTask(task({ dueDay: '2026-12-05' }), 'move', 1)).toEqual({ startDay: null, dueDay: '2026-12-06' });
  });

  it('progress counts subtasks', () => {
    const map = progressMap([task({ id: 'p' }), task({ id: 'c1', parentId: 'p', status: 'done' }), task({ id: 'c2', parentId: 'p' })]);
    expect(map.get('p')).toBe(50);
  });
});
