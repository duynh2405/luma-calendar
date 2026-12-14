/**
 * Timeline layout (pure): one group per calendar, bars by day, packed into lanes.
 * Tasks run from their start day to their due day and carry progress.
 */
import type { Calendar, CalendarEvent, ID, Task } from '../model/types';
import { taskProgress } from '../tasks/tasks';
import { addDays, type DayKey } from '../time/days';
import { layoutSpanRow, type SpanBar } from './layout';

export type TimelineZoom = 14 | 31 | 92;
export const TIMELINE_ZOOMS: TimelineZoom[] = [14, 31, 92];

export interface TimelineGroup {
  /** null = tasks without a calendar. */
  calendar: Calendar | null;
  bars: SpanBar[];
  lanes: number;
}

/** Days a task covers on the timeline; null when it has no date at all. */
export function taskSpan(t: Task): { start: DayKey; end: DayKey } | null {
  const last = t.dueDay ?? t.startDay;
  if (!last) return null;
  const first = t.startDay && t.startDay < last ? t.startDay : last;
  return { start: first, end: addDays(last, 1) };
}

/** Days moved/resized by a drag on a task bar. A task with one date only keeps one date when moved. */
export function dragTask(t: Task, mode: 'move' | 'resize', days: number): Pick<Task, 'startDay' | 'dueDay'> | null {
  const span = taskSpan(t);
  if (!span || !days) return null;
  if (mode === 'move') {
    return { startDay: t.startDay && addDays(t.startDay, days), dueDay: t.dueDay && addDays(t.dueDay, days) };
  }
  const dueDay = addDays(span.end, days - 1);
  return dueDay < span.start ? null : { startDay: span.start === dueDay ? t.startDay : span.start, dueDay };
}

/** `labelCols`: days each title needs. Short bars write their title past their end, so lanes keep that room free. */
export function layoutTimeline(items: CalendarEvent[], calendars: Calendar[], days: DayKey[], tz: string, labelCols = 1): TimelineGroup[] {
  const byCalendar = new Map<ID, CalendarEvent[]>();
  for (const e of items) {
    const list = byCalendar.get(e.calendarId);
    if (list) list.push(e);
    else byCalendar.set(e.calendarId, [e]);
  }
  const group = (calendar: Calendar | null): TimelineGroup => {
    const laneEnds: number[] = [];
    const bars = layoutSpanRow(byCalendar.get(calendar?.id ?? '') ?? [], days, tz, true).map((b) => {
      const free = laneEnds.findIndex((end) => end <= b.startCol);
      const lane = free < 0 ? laneEnds.length : free;
      laneEnds[lane] = b.startCol + Math.max(b.span, labelCols);
      return { ...b, lane };
    });
    return { calendar, bars, lanes: bars.reduce((n, b) => Math.max(n, b.lane + 1), 0) };
  };
  const out = calendars.map(group);
  const loose = group(null);
  return loose.bars.length ? [...out, loose] : out;
}

/** Progress of every task by id, counting its subtasks and checklist. */
export function progressMap(tasks: Task[]): Map<ID, number> {
  const children = new Map<ID, Task[]>();
  for (const t of tasks) {
    if (!t.parentId) continue;
    const list = children.get(t.parentId);
    if (list) list.push(t);
    else children.set(t.parentId, [t]);
  }
  return new Map(tasks.map((t) => [t.id, taskProgress(t, children.get(t.id) ?? [])]));
}
