/** Native (Android/iOS): schedule planned reminders as local notifications (work offline, survive restarts). */
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PlannedReminder } from '@/core/reminders/reminders';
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
  Notifications.addNotificationResponseReceivedListener((r) => {
    const mins = SNOOZES[r.actionIdentifier];
    if (!mins) return;
    const c = r.notification.request.content;
    void Notifications.scheduleNotificationAsync({
      identifier: `${SNOOZE_PREFIX}${Date.now()}`,
      content: { title: c.title ?? '', body: c.body ?? '', data: c.data, categoryIdentifier: CATEGORY },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: mins * 60, channelId: CHANNEL },
    });
  });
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

/** Replace everything scheduled with `list` (ids are stable, so this is idempotent). */
export async function applyReminders(list: PlannedReminder[], body: (p: PlannedReminder) => string): Promise<void> {
  await setup();
  if ((await reminderPermission()) !== 'granted') return;
  await registerCategory();
  // Cancel our plan but keep pending snoozes.
  for (const n of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!n.identifier.startsWith(SNOOZE_PREFIX)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  for (const p of list) {
    await Notifications.scheduleNotificationAsync({
      identifier: p.id,
      content: { title: p.title, body: body(p), categoryIdentifier: CATEGORY, data: { kind: p.kind, refId: p.refId, day: p.day } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(p.fireAt), channelId: CHANNEL },
    });
  }
}
