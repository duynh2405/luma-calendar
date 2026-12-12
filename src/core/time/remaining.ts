/** "Time left until" helpers for the Upcoming screen. Pure: `nowMs` is always passed in. */

export interface RemainingText {
  /** 'now' (already started), 'min', 'hour', 'day' */
  unit: 'now' | 'min' | 'hour' | 'day';
  text: string;
}

/** Human "còn 25 phút" / "còn 2 giờ 10 phút" / "còn 3 ngày"; "Đang diễn ra" when the start has passed. */
export function formatRemaining(startMs: number, nowMs: number, locale: 'vi' | 'en'): RemainingText {
  const vi = locale === 'vi';
  const mins = Math.ceil((startMs - nowMs) / 60_000);
  if (mins <= 0) return { unit: 'now', text: vi ? 'Đang diễn ra' : 'Happening now' };
  if (mins < 60) return { unit: 'min', text: vi ? `Còn ${mins} phút` : `In ${mins} min` };
  if (mins < 1440) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return { unit: 'hour', text: vi ? `Còn ${h} giờ${m ? ` ${m} phút` : ''}` : `In ${h} h${m ? ` ${m} min` : ''}` };
  }
  const d = Math.floor(mins / 1440);
  return { unit: 'day', text: vi ? `Còn ${d} ngày` : `In ${d} day${d > 1 ? 's' : ''}` };
}

/**
 * The next timed appointment: the earliest not-all-day, not-done item that has not ended yet.
 * All-day items and tasks never count, so they cannot hide the nearest real appointment.
 */
export function pickNextAppointment<T extends { allDay: boolean; start: string; end: string }>(
  items: T[],
  nowMs: number,
  isDone: (item: T) => boolean = () => false,
): T | null {
  let best: T | null = null;
  for (const it of items) {
    if (it.allDay || isDone(it) || Date.parse(it.end) <= nowMs) continue;
    if (!best || Date.parse(it.start) < Date.parse(best.start)) best = it;
  }
  return best;
}
