/** Defaults for newly created events (owner's choice 12/12/2026). Existing events are never changed. */
export const DEFAULT_EVENT_COLOR = '#E03131';
/** Reminder offsets in minutes before the start: 1 day. */
export const DEFAULT_EVENT_REMINDERS: readonly number[] = [1440];
/** Longest custom reminder offered: 365 days, in minutes. */
export const MAX_REMINDER_MIN = 365 * 1440;
