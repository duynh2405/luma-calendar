import { expect, it } from 'vitest';

import type { CalendarEvent, Task } from '../model/types';
import { widgetItems } from './items';

const TZ = 'Asia/Ho_Chi_Minh';
const nowMs = Date.parse('2026-12-14T03:00:00Z'); // 10:00 local
const ev = (o: object) => ({ id: 'e', title: 'E', calendarId: 'c', allDay: false, start: '2026-12-14T02:00:00.000Z', end: '2026-12-14T04:00:00.000Z', timeZone: TZ, ...o }) as CalendarEvent;
const task = (o: object) => ({ id: 't', title: 'T', parentId: null, status: 'todo', dueDay: '2026-12-15', dueMin: null, ...o }) as Task;
const items = (events: CalendarEvent[], tasks: Task[] = []) =>
  widgetItems({ events, tasks, tz: TZ, nowMs, locale: 'vi', timeFormat: '24h', colorOf: () => '#000000' });

it('lists running and coming items in order with written-out dates', () => {
  const list = items(
    [ev({}), ev({ id: 'past', end: '2026-12-14T02:30:00.000Z' }), ev({ id: 'ad', title: 'A', allDay: true, start: '2026-12-16', end: '2026-12-17', timeZone: null })],
    [task({}), task({ id: 'late', dueDay: '2026-12-10' }), task({ id: 'done', status: 'done' })],
  );
  expect(list.map((i) => [i.title, i.when])).toEqual([['E', 'T2 14/12 · 09:00'], ['T', 'T3 15/12'], ['A', 'T4 16/12']]);
  expect(list[0]).toMatchObject({ until: Date.parse('2026-12-14T04:00:00Z'), url: 'lumacalendar://calendar?event=e&day=2026-12-14' });
  expect(list[2].until).toBe(Date.parse('2026-12-16T17:00:00Z'));
});

it('links to one occurrence of a series', () => {
  const list = items([ev({ recurrence: { freq: 'daily', interval: 1 } })]);
  expect(list[1].url).toBe('lumacalendar://calendar?event=e%402026-12-15&day=2026-12-15');
});
