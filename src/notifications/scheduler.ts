/** Native (Android/iOS): schedule planned reminders as local notifications (work offline, survive restarts). */
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { expandEvents } from '@/core/recurrence/expand';
import { useUi } from '@/features/calendar/ui-store';
import { Platform } from 'react-native';

import type { PlannedReminder } from '@/core/reminders/reminders';
import { profileId } from '@/data/profile';
import { useData } from '@/data/store';
import { translate } from '@/i18n';

export type Permission = 'granted' | 'denied' | 'undetermined';
const CHANNEL = 'reminders';
const CATEGORY = 'reminder';
const SNOOZE_PREFIX = 'snooze:';
/** Action id → minutes. */
const SNOOZES: Record<string, number> = { snooze10: 10, snooze60: 60 };
let ready = false;

/** Action-button labels follow the app language, so re-register whenever we schedule (cheap). */
async function registerCategory() {
  const loc = useData.getState().settings.locale;
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: 'snooze10', buttonTitle: translate(loc, 'snooze10'), options: { opensAppToForeground: false } },
    { identifier: 'snooze60', buttonTitle: translate(loc, 'snooze60'), options: { opensAppToForeground: false } },
  ]);
}

async function setup() {
  if (ready) return;
  ready = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
  // Snooze = a one-off notification for later; it keeps the original content and survives replanning.
  function handle(r: Notifications.NotificationResponse) {
    Notifications.clearLastNotificationResponse();
    const mins = SNOOZES[r.actionIdentifier];
    const c = r.notification.request.content;
    if (c.data?.owner !== (profileId ?? 'guest')) return;
    if (r.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
      const { day, refId, kind } = c.data;
      if (typeof day !== 'string' || typeof refId !== 'string') return;
      const state = useData.getState();
      const ui = useUi.getState();
      if (kind === 'digest') {
        // Nothing to open: the calendar on that day is the answer.
      } else if (kind === 'task') {
        if (!state.tasks[refId] || state.tasks[refId].deletedAt) return;
        ui.openTask(refId);
      } else {
        const event = state.events[refId];
        if (!event || event.deletedAt) return;
        const instance = expandEvents([event], day, day, state.settings.timeZone)
          .find(i => !c.data?.sourceId || c.data.sourceId === 'e:' + refId + ':' + (i.occurrenceDay ?? day));
        if (!instance) return;
        ui.openEditor({ mode: 'edit', id: instance.id, instance });
      }
      ui.setCursor(day);
      router.replace('/calendar');
      return;
    }
    if (!mins || !keepSnooze(c.data)) return;
    void Notifications.scheduleNotificationAsync({
      identifier: `${SNOOZE_PREFIX}${Date.now()}`,
      content: { title: c.title ?? '', body: c.body ?? '', data: c.data, categoryIdentifier: CATEGORY },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: mins * 60, channelId: CHANNEL },
    }).catch(() => console.warn('Snooze failed'));
  }
  Notifications.addNotificationResponseReceivedListener(handle);
  const last = Notifications.getLastNotificationResponse();
  if (last) handle(last);
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: translate(useData.getState().settings.locale, 'reminderChannel'),
      // eslint-disable-next-line import/namespace -- re-exported enum (export * from the types file)
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
    });
  }
}

export async function reminderPermission(): Promise<Permission> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestReminderPermission(): Promise<Permission> {
  await setup();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted ? 'granted' : 'denied';
}

export async function clearReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
}

function keepSnooze(data: Record<string, unknown>) {
  if (data.owner !== (profileId ?? 'guest') || typeof data.refId !== 'string') return false;
  const s = useData.getState();
  if (data.kind === 'task') {
    const task = s.tasks[data.refId];
    return task && !task.deletedAt && task.status !== 'done' && task.status !== 'cancelled' && task.dueDay === data.dueDay;
  }
  const event = s.events[data.refId];
  return event && !event.deletedAt && !event.doneAt && event.updatedAt === data.revision;
}

export async function applyReminders(list: PlannedReminder[], body: (p: PlannedReminder) => string): Promise<void> {
  await setup();
  if ((await reminderPermission()) !== 'granted') return;
  await registerCategory();
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  const existing = new Map(pending.map(n => [n.identifier, n.content]));
  const wanted = new Set(list.map(p => p.id));
  const errors: unknown[] = [];
  for (const n of pending) {
    if (wanted.has(n.identifier)) continue;
    if (n.identifier.startsWith(SNOOZE_PREFIX) && keepSnooze(n.content.data ?? {})) continue;
    if (/^(e:|t:|o:|d:|snooze:)/.test(n.identifier)) {
      await Notifications.cancelScheduledNotificationAsync(n.identifier).catch(err => errors.push(err));
    }
  }
  const s = useData.getState();
  for (const p of list) {
    const old = existing.get(p.id);
    const data = { sourceId: p.id.split('|')[0], kind: p.kind, refId: p.refId, day: p.day, fireAt: p.fireAt, owner: profileId ?? 'guest',
      revision: s.events[p.refId]?.updatedAt ?? '', dueDay: s.tasks[p.refId]?.dueDay ?? '' };
    const message = body(p);
    if (old && old.title === p.title && old.body === message &&
      Object.entries(data).every(([key, value]) => old.data?.[key] === value)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      // Snoozing is for a single item, not for the morning summary.
      content: { title: p.title, body: message, data, ...(p.kind === 'digest' ? {} : { categoryIdentifier: CATEGORY }) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(p.fireAt), channelId: CHANNEL },
    }).catch(err => errors.push(err));
  }
  if (errors.length) throw errors[0];
}

/** One notification in a minute, to check that the phone delivers while Luma is closed and the screen is off. */
export async function sendTestReminder(title: string, body: string): Promise<void> {
  await setup();
  await Notifications.scheduleNotificationAsync({
    identifier: 'test',
    content: { title, body },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(Date.now() + 60_000), channelId: CHANNEL },
  });
}
