import { describe, expect, it } from 'vitest';

import { formatRemaining, pickNextAppointment } from './remaining';

const now = Date.parse('2026-12-12T03:00:00Z');
const min = (n: number) => now + n * 60_000;

describe('formatRemaining', () => {
  it('minutes, hours, days', () => {
    expect(formatRemaining(min(25), now, 'vi').text).toBe('Còn 25 phút');
    expect(formatRemaining(min(130), now, 'vi').text).toBe('Còn 2 giờ 10 phút');
    expect(formatRemaining(min(120), now, 'vi').text).toBe('Còn 2 giờ');
    expect(formatRemaining(min(3 * 1440 + 5), now, 'vi').text).toBe('Còn 3 ngày');
    expect(formatRemaining(min(90), now, 'en').text).toBe('In 1 h 30 min');
  });
  it('rounds seconds up and reports started items', () => {
    expect(formatRemaining(now + 30_000, now, 'vi').text).toBe('Còn 1 phút');
    expect(formatRemaining(now, now, 'vi').unit).toBe('now');
    expect(formatRemaining(min(-5), now, 'en').text).toBe('Happening now');
  });
});

describe('pickNextAppointment', () => {
  const ev = (start: number, end: number, allDay = false) => ({
    allDay, start: new Date(start).toISOString(), end: new Date(end).toISOString(),
  });
  it('ignores all-day and finished items and picks the earliest upcoming', () => {
    const allDay = ev(min(-600), min(900), true);
    const ended = ev(min(-120), min(-60));
    const late = ev(min(300), min(360));
    const soon = ev(min(40), min(100));
    expect(pickNextAppointment([allDay, ended, late, soon], now)).toBe(soon);
  });
  it('keeps an appointment that is in progress', () => {
    const running = ev(min(-10), min(30));
    expect(pickNextAppointment([ev(min(60), min(90)), running], now)).toBe(running);
  });
  it('skips done items and returns null when nothing is left', () => {
    const a = ev(min(10), min(20));
    expect(pickNextAppointment([a], now, () => true)).toBeNull();
    expect(pickNextAppointment([], now)).toBeNull();
  });
});
