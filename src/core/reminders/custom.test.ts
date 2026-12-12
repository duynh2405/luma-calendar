import { describe, expect, it } from 'vitest';

import { customReminderMinutes } from './custom';

describe('customReminderMinutes', () => {
  it('converts units to minutes', () => {
    expect(customReminderMinutes('45', 'minute')).toBe(45);
    expect(customReminderMinutes('2', 'hour')).toBe(120);
    expect(customReminderMinutes('3', 'day')).toBe(4320);
    expect(customReminderMinutes('2', 'week')).toBe(20160);
  });
  it('rejects empty, zero, non-numeric and over 365 days', () => {
    expect(customReminderMinutes('', 'day')).toBeNull();
    expect(customReminderMinutes('0', 'day')).toBeNull();
    expect(customReminderMinutes('1.5', 'day')).toBeNull();
    expect(customReminderMinutes('abc', 'day')).toBeNull();
    expect(customReminderMinutes('366', 'day')).toBeNull();
    expect(customReminderMinutes('365', 'day')).toBe(365 * 1440);
    expect(customReminderMinutes('99999', 'week')).toBeNull();
  });
});
