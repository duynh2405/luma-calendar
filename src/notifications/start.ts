/** Keeps OS notifications in step with the data: replan shortly after changes and every 10 minutes. */
import { create } from 'zustand';
import { DIGEST_DAYS, planDigest } from '@/core/reminders/digest';
import { MAX_SCHEDULED, planReminders, reminderBody } from '@/core/reminders/reminders';
import { useData } from '@/data/store';

import { updateWidget } from '@/widget/update';

import { setQueuePlan } from './push-queue';
import { applyReminders, clearReminders } from './scheduler';

let timer: ReturnType<typeof setTimeout> | null = null;
let started = false;

export const useReminderStatus = create<{ failed: boolean }>(() => ({ failed: false }));
let current: Promise<void> | undefined;
let dirty = false;
let stopped = false;
export async function stopReminders() {
  stopped = true;
  if (timer) clearTimeout(timer);
  await current?.catch(() => {});
  await clearReminders();
}

export function replanReminders(): Promise<void> {
  dirty = true;
  current ??= Promise.resolve().then(async () => {
    try {
      while (dirty && !stopped) {
        dirty = false;
        await plan();
        useReminderStatus.setState({ failed: false });
      }
    } catch (err) {
      useReminderStatus.setState({ failed: true });
      throw err;
    } finally {
      current = undefined;
    }
  });
  return current;
}

async function plan() {
  const s = useData.getState();
  if (!s.loaded) return;
  const tz = s.settings.timeZone;
  const calendars = s.calendars;
  const shown = (id: string | null) => !id || (!!calendars[id] && !calendars[id].deletedAt && !calendars[id].archivedAt);
  const events = Object.values(s.events).filter((e) => shown(e.calendarId));
  const tasks = Object.values(s.tasks).filter((t) => shown(t.calendarId));
  const nowMs = Date.now();
  try {
    updateWidget(events, tasks);
  } catch {
    console.warn('Widget update failed'); // never let the widget stop the reminders
  }
  const digest = planDigest({ events, tasks, tz, nowMs, atMin: s.settings.digestMin, locale: s.settings.locale });
  const reminders = planReminders({
    events,
    tasks,
    tz,
    nowMs,
    // The OS and the server keep a limited number, so the summaries take their places out of the same total.
    limit: digest.length ? MAX_SCHEDULED - DIGEST_DAYS : MAX_SCHEDULED,
    quiet: { startMin: s.settings.quietStart ?? 0, endMin: s.settings.quietEnd ?? 0 },
  });
  const list = [...digest, ...reminders];
  const body = (p: (typeof list)[number]) => p.text ?? reminderBody(p, s.settings.locale, tz);
  setQueuePlan(list.map((p) => ({ id: p.id, fireAt: p.fireAt, title: p.title, body: body(p) })));
  await applyReminders(list, body);
}

function schedule(ms: number) {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void replanReminders().catch(() => console.warn('Reminder planning failed')), ms);
}

export function startReminders() {
  if (started) return;
  started = true;
  useData.subscribe((s, prev) => {
    if (s.settings.locale !== prev.settings.locale || s.events !== prev.events || s.tasks !== prev.tasks || s.calendars !== prev.calendars || s.settings.timeZone !== prev.settings.timeZone || s.settings.quietStart !== prev.settings.quietStart || s.settings.quietEnd !== prev.settings.quietEnd || s.settings.digestMin !== prev.settings.digestMin) schedule(1500);
  });
  setInterval(() => schedule(0), 10 * 60_000);
  schedule(500);
  // Web: the page may be frozen right after it is hidden, so do not leave a fresh change waiting on the timer.
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') schedule(0);
    });
  }
}
