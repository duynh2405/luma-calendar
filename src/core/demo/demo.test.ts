import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { mergeBackup, parseBackup } from '../model/backup';
import { validateCalendar, validateEvent, validateTask } from '../model/validate';
import { dayInfo } from '../lunar/dayinfo';
import { addDays } from '../time/days';
import { buildDemoBackup } from './demo';

const TODAY = '2026-12-12';

describe('demo data', () => {
  const backup = buildDemoBackup(TODAY);

  it('is valid and survives a JSON round trip', () => {
    for (const c of backup.calendars) expect(validateCalendar(c)).toEqual([]);
    for (const e of backup.events) expect(validateEvent(e)).toEqual([]);
    for (const t of backup.tasks ?? []) expect(validateTask(t)).toEqual([]);
    expect(parseBackup(JSON.stringify(backup)).events).toHaveLength(backup.events.length);
  });

  it('is deterministic and merges idempotently', () => {
    expect(JSON.stringify(buildDemoBackup(TODAY))).toBe(JSON.stringify(backup));
    const byId = <T extends { id: string }>(list: T[]) => Object.fromEntries(list.map((x) => [x.id, x]));
    const once = mergeBackup({ calendars: {}, events: {}, tasks: {} }, backup);
    expect(once.stats.added).toBe(backup.calendars.length + backup.events.length + (backup.tasks ?? []).length);
    const twice = mergeBackup(
      { calendars: byId(once.calendars), events: byId(once.events), tasks: byId(once.tasks) },
      backup,
    );
    expect(twice.stats.added).toBe(0);
  });

  it('puts the lunar anniversaries on a real lunar date (rằm tháng 11 / 16 tháng 11)', () => {
    const ghost = backup.events.find((e) => e.title === 'Giỗ ông nội')!;
    const rams = backup.events.find((e) => e.title === 'Cúng rằm')!;
    expect(ghost.start).toBe(addDays(TODAY, 11));
    expect(dayInfo(ghost.start as string).lunar.day).toBe(15);
    expect(dayInfo(rams.start as string).lunar.day).toBe(15);
  });

  it('writes docs/store/demo-data.json when WRITE_DEMO=1', () => {
    if (process.env.WRITE_DEMO !== '1') return;
    writeFileSync('docs/store/demo-data.json', JSON.stringify(backup, null, 2) + '\n', 'utf8');
  });
});
