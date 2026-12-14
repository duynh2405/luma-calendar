/**
 * Large synthetic data set for speed checks (perf.test.ts). Pure and deterministic; never imported
 * by the app. To try it by hand, export it as a backup JSON (see docs/HIEU-NANG.md) and import it
 * into a clean, signed-out browser profile.
 */
import { createBackup, type BackupFile } from '../model/backup';
import type { CalendarEvent, Task } from '../model/types';
import type { Recurrence } from '../recurrence/recurrence';
import { addDays, type DayKey, weekday } from '../time/days';
import { wallToInstant } from '../time/zone';
import { buildDemoBackup } from './demo';

export const BIG_SIZES = { events: 5000, series: 500, tasks: 1000 };

const TITLES = ['Họp nhóm thiết kế', 'Gặp khách hàng', 'Đi bơi', 'Duyệt bản in', 'Ăn tối cùng gia đình', 'Tập huấn âm thanh', 'Khảo sát địa điểm'];
const PLACES = ['', '', 'Phòng họp 2', 'Nhà thi đấu Phú Thọ', 'Quận 7'];
const RULES: Recurrence[] = [
  { freq: 'weekly', interval: 1 },
  { freq: 'weekly', interval: 1 },
  { freq: 'weekly', interval: 2, byWeekday: [1, 4] },
  { freq: 'weekly', interval: 1, byWeekday: [1, 2, 3, 4, 5] },
  { freq: 'daily', interval: 3 },
  { freq: 'monthly', interval: 1 },
  { freq: 'monthly', interval: 1, monthlyMode: 'nthWeekday' },
  { freq: 'yearly', interval: 1 },
  { freq: 'lunarMonthly', interval: 1, leapMode: 'regularOnly' },
  { freq: 'lunarYearly', interval: 1, leapMode: 'regularOnly' },
];

/** `today` sits in the middle of a two-year spread. */
export function buildBigBackup(today: DayKey, sizes = BIG_SIZES): BackupFile {
  const demo = buildDemoBackup(today);
  const { calendars, settings } = demo;
  const tz = settings.timeZone;
  const template = demo.events[0];
  let seed = 1;
  const rnd = (n: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  const uid = (prefix: number, n: number) => `0000000${prefix}-0000-7000-8000-${String(n).padStart(12, '0')}`;

  const make = (id: string, day: DayKey, allDay: boolean, recurrence: Recurrence | null): CalendarEvent => {
    const base = {
      ...template,
      id,
      calendarId: calendars![rnd(calendars!.length)].id,
      title: `${TITLES[rnd(TITLES.length)]} ${rnd(1000)}`,
      location: PLACES[rnd(PLACES.length)],
      description: rnd(4) ? '' : 'Chuẩn bị tài liệu, xác nhận lại giờ với mọi người.',
      reminders: rnd(5) ? [] : [30],
      recurrence,
      exdates: [],
    };
    if (allDay) return { ...base, allDay: true, timeZone: null, start: day, end: addDays(day, 1 + (rnd(10) ? 0 : 2)) };
    const min = 7 * 60 + rnd(56) * 15;
    return {
      ...base,
      allDay: false,
      timeZone: tz,
      start: wallToInstant(day, min, tz),
      end: wallToInstant(day, min + 30 + rnd(8) * 15, tz),
    };
  };

  const events: CalendarEvent[] = [];
  for (let i = 0; i < sizes.events; i++) events.push(make(uid(1, i), addDays(today, rnd(730) - 365), !rnd(10), null));
  for (let i = 0; i < sizes.series; i++) {
    const rule = RULES[i % RULES.length];
    const day = addDays(today, -rnd(365));
    const lunar = rule.freq === 'lunarMonthly' || rule.freq === 'lunarYearly';
    events.push(
      make(uid(2, i), day, lunar, rule.freq === 'weekly' && rule.byWeekday ? rule : rule.freq === 'weekly' ? { ...rule, byWeekday: [weekday(day)] } : rule),
    );
  }

  const tasks: Task[] = Array.from({ length: sizes.tasks }, (_, i) => ({
    ...demo.tasks![0],
    id: uid(3, i),
    title: `Công việc ${TITLES[rnd(TITLES.length)].toLowerCase()} ${i}`,
    dueDay: i % 7 === 0 ? null : addDays(today, rnd(730) - 365),
    dueMin: null,
    status: i % 3 === 0 ? 'done' : 'todo',
    reminders: rnd(5) ? [] : [0],
    sortOrder: i,
  }));

  return createBackup(settings, calendars!, events, tasks, demo.exportedAt);
}
