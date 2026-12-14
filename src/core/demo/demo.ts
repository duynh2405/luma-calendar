/**
 * Demo data for store screenshots. Pure and deterministic: the same `today` always gives the same
 * file. It is never loaded by the app itself; it is exported as a backup JSON (see docs/store/README.md)
 * and imported by hand into a clean browser profile or emulator, so it can never reach a real account.
 */
import { createBackup, type BackupFile } from '../model/backup';
import type { AllDayEvent, Calendar, CalendarEvent, Settings, Task, TimedEvent } from '../model/types';
import { addDays, type DayKey } from '../time/days';
import { wallToInstant } from '../time/zone';

const TZ = 'Asia/Ho_Chi_Minh';

export const DEMO_SETTINGS: Settings = {
  locale: 'vi', theme: 'light', timeZone: TZ, weekStart: 1, timeFormat: '24h',
  workStart: 5 * 60, workEnd: 23 * 60, showWeekends: true, showLunar: true, showHolidays: true,
  defaultView: 'month', defaultDurationMin: 60, quietStart: 0, quietEnd: 0, digestMin: null, savedViews: [],
};

function id(n: number): string {
  return `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;
}

/** `today` = the day the screenshots are meant to show as "hôm nay". */
export function buildDemoBackup(today: DayKey): BackupFile {
  const stamp = wallToInstant(today, 8 * 60, TZ);
  const base = { createdAt: stamp, updatedAt: stamp, deletedAt: null };
  const day = (n: number) => addDays(today, n);

  const calendars: Calendar[] = [
    { ...base, id: id(1), name: 'Công việc', color: '#4A5BB5', icon: 'briefcase', sortOrder: 0, visible: true, isDefault: true, archivedAt: null },
    { ...base, id: id(2), name: 'Gia đình', color: '#C2255C', icon: 'home', sortOrder: 1, visible: true, isDefault: false, archivedAt: null },
    { ...base, id: id(3), name: 'Cá nhân', color: '#0CA678', icon: 'user', sortOrder: 2, visible: true, isDefault: false, archivedAt: null },
  ];

  const common = { description: '', location: '', color: null, recurrence: null, exdates: [], reminders: [] };
  const timed = (n: number, cal: number, title: string, d: number, h: number, min: number, lenMin: number, extra: Partial<TimedEvent> = {}): TimedEvent => ({
    ...base, ...common, id: id(n), calendarId: id(cal), title, allDay: false, timeZone: TZ,
    start: wallToInstant(day(d), h * 60 + min, TZ), end: wallToInstant(day(d), h * 60 + min + lenMin, TZ), ...extra,
  });
  const allDay = (n: number, cal: number, title: string, d: number, extra: Partial<AllDayEvent> = {}): AllDayEvent => ({
    ...base, ...common, id: id(n), calendarId: id(cal), title, allDay: true, timeZone: null,
    start: day(d), end: day(d + 1), ...extra,
  });

  const events: CalendarEvent[] = [
    timed(10, 1, 'Họp nhóm thiết kế', 0, 9, 30, 60, { location: 'Phòng họp 2', reminders: [10] }),
    timed(11, 1, 'Gặp khách duyệt báo giá', 0, 14, 0, 90, { reminders: [30] }),
    timed(12, 3, 'Đi bơi', 0, 18, 0, 60),
    timed(13, 1, 'Duyệt bản in', 1, 10, 0, 60),
    timed(14, 2, 'Ăn tối cùng gia đình', 3, 18, 30, 120),
    timed(15, 1, 'Họp tuần', 2, 9, 0, 45, { recurrence: { freq: 'weekly', interval: 1, byWeekday: [new Date(day(2) + 'T00:00:00Z').getUTCDay()] } }),
    // Giỗ lặp theo ÂM lịch hằng năm; ngày bắt đầu là ngày dương tương ứng trong năm demo.
    allDay(20, 2, 'Giỗ ông nội', 11, { recurrence: { freq: 'lunarYearly', interval: 1, leapMode: 'regularOnly' } }),
    allDay(21, 2, 'Cúng rằm', 11, { recurrence: { freq: 'lunarMonthly', interval: 1, leapMode: 'regularOnly' } }),
    allDay(22, 3, 'Nghỉ phép', 6),
  ];

  const task = (n: number, title: string, dueOffset: number | null, extra: Partial<Task> = {}): Task => ({
    ...base, id: id(n), title, notes: '', calendarId: id(1), parentId: null, status: 'todo', priority: 0,
    startDay: null, dueDay: dueOffset === null ? null : day(dueOffset), dueMin: null, estimateMin: null,
    progress: null, checklist: [], tags: [], links: [], recurrence: null, completions: [], completedAt: null,
    sortOrder: n, linkedEventId: null, linkRole: null, reminders: [], ...extra,
  });
  const tasks: Task[] = [
    task(30, 'Gửi báo giá cho khách', 0, { priority: 3, dueMin: 9 * 60 }),
    task(31, 'Đặt vé về quê', 4, { priority: 2, calendarId: id(2) }),
    task(32, 'Nộp hóa đơn điện', -2, { priority: 2 }),
    task(33, 'Mua quà sinh nhật mẹ', 5, {
      calendarId: id(2), checklist: [
        { id: id(34), text: 'Chọn quà', done: true },
        { id: id(35), text: 'Gói quà', done: false },
      ],
    }),
    task(36, 'Dọn hộp thư', null, { calendarId: null }),
    task(37, 'In hợp đồng', -1, { status: 'done', completedAt: stamp }),
  ];

  return createBackup(DEMO_SETTINGS, calendars, events, tasks, stamp);
}
