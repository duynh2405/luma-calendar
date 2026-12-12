import { MAX_REMINDER_MIN } from '../model/defaults';

export const REMINDER_UNITS = { minute: 1, hour: 60, day: 1440, week: 10080 } as const;
export type ReminderUnit = keyof typeof REMINDER_UNITS;

/** Minutes for "n × unit", or null when `n` is not a whole number in 1…MAX_REMINDER_MIN minutes. */
export function customReminderMinutes(n: string, unit: ReminderUnit): number | null {
  if (!/^\d{1,5}$/.test(n.trim())) return null;
  const min = Number(n) * REMINDER_UNITS[unit];
  return min >= 1 && min <= MAX_REMINDER_MIN ? min : null;
}
