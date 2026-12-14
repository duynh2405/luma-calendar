import { beforeEach, expect, it, vi } from 'vitest';
import type { PlannedReminder } from '@/core/reminders/reminders';

const os = vi.hoisted(() => ({
  getAllScheduledNotificationsAsync: vi.fn(),
  scheduleNotificationAsync: vi.fn(),
  cancelScheduledNotificationAsync: vi.fn(),
  getPermissionsAsync: async () => ({ granted: true }),
  setNotificationCategoryAsync: vi.fn(),
  setNotificationHandler: vi.fn(),
  addNotificationResponseReceivedListener: vi.fn(),
  getLastNotificationResponse: () => null,
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));
vi.mock('expo-notifications', () => os);
vi.mock('expo-router', () => ({ router: {} }));
vi.mock('react-native', () => ({ Platform: { OS: 'ios' } }));
vi.mock('@/features/calendar/ui-store', () => ({ useUi: {} }));
vi.mock('@/data/profile', () => ({ profileId: 'A' }));
vi.mock('@/data/store', () => ({ useData: { getState: () => ({ settings: { locale: 'vi' }, events: {}, tasks: {} }) } }));
vi.mock('@/i18n', () => ({ translate: () => '' }));

const { applyReminders } = await import('./scheduler');
const item = { id: 'e:1:2026-12-15|0', kind: 'event', refId: '1', title: 'Họp', day: '2026-12-15',
  fireAt: '2026-12-15T01:00:00Z' } as PlannedReminder;
beforeEach(() => {
  vi.clearAllMocks();
  os.getAllScheduledNotificationsAsync.mockResolvedValue([]);
  os.scheduleNotificationAsync.mockResolvedValue('ok');
  os.cancelScheduledNotificationAsync.mockResolvedValue(undefined);
});

it('retains unchanged requests and replaces changed ones by ID', async () => {
  await applyReminders([item], () => 'body');
  os.getAllScheduledNotificationsAsync.mockResolvedValue([os.scheduleNotificationAsync.mock.calls[0][0]]);
  await applyReminders([item], () => 'body');
  expect(os.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  await applyReminders([item], () => 'changed');
  expect(os.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  expect(os.cancelScheduledNotificationAsync).not.toHaveBeenCalled();
});

it('drops stale reminders and other profile snoozes without touching unrelated notifications', async () => {
  os.getAllScheduledNotificationsAsync.mockResolvedValue(['t:old', 'snooze:2', 'other'].map(identifier => ({
    identifier, content: { data: { owner: 'B' } },
  })));
  await applyReminders([], () => '');
  expect(os.cancelScheduledNotificationAsync.mock.calls).toEqual([['t:old'], ['snooze:2']]);
});

it('continues on a scheduling error and reports failure', async () => {
  os.scheduleNotificationAsync.mockRejectedValueOnce(new Error('permission'));
  await expect(applyReminders([item, { ...item, id: 'e:2' }], () => '')).rejects.toThrow('permission');
  expect(os.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
});
