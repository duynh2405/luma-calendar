/**
 * Web: Notification API + timers. Only reminders due within the next 24 h are armed and only while the
 * app/tab is open. When Web Push is on (push.web.ts) the server sends them instead, so nothing is armed here.
 */
import type { PlannedReminder } from '@/core/reminders/reminders';

import { pushState } from './push';

export type Permission = 'granted' | 'denied' | 'undetermined';
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export async function reminderPermission(): Promise<Permission> {
  if (typeof Notification === 'undefined') return 'denied';
  return Notification.permission === 'default' ? 'undetermined' : Notification.permission;
}

export async function requestReminderPermission(): Promise<Permission> {
  if (typeof Notification === 'undefined') return 'denied';
  const r = await Notification.requestPermission();
  return r === 'default' ? 'undetermined' : r;
}

/** iOS home-screen apps and Chrome on Android only allow notifications through the service worker. */
async function show(title: string, options: NotificationOptions) {
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker?.active) await worker.showNotification(title, options);
    else new Notification(title, options);
  } catch {
    // notifications unavailable in this context
  }
}

export async function applyReminders(list: PlannedReminder[], body: (p: PlannedReminder) => string): Promise<void> {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
  if ((await reminderPermission()) !== 'granted' || (await pushState()) === 'on') return;
  const now = Date.now();
  for (const p of list) {
    const wait = Date.parse(p.fireAt) - now;
    if (wait < 0 || wait > 24 * 3600_000) continue;
    timers.set(
      p.id,
      setTimeout(() => {
        void show(p.title, { body: body(p), tag: p.id, icon: '/icon-192.png' });
      }, wait),
    );
  }
}

export async function clearReminders() {
  for (const t of timers.values()) clearTimeout(t);
  timers.clear();
}
