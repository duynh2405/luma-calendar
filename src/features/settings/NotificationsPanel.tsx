import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { useLocale } from '@/i18n';
import { type Permission, reminderPermission, requestReminderPermission } from '@/notifications/scheduler';
import { disablePush, enablePush, type PushState, pushState, sendTestPush } from '@/notifications/push';
import { replanReminders, useReminderStatus } from '@/notifications/start';
import { useData } from '@/data/store';
import { TimeInput } from '@/ui/DateTimeInputs';
import { Button, Toggle, Txt } from '@/ui/primitives';

import { BatteryGuide } from './BatteryGuide';

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromHHMM = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));

export function NotificationsPanel() {
  const failed = useReminderStatus(s => s.failed);
  const vi = useLocale() === 'vi';
  const [perm, setPerm] = useState<Permission | null>(null);
  useEffect(() => {
    void reminderPermission().then(setPerm);
  }, []);

  const qs = useData((x) => x.settings.quietStart ?? 0);
  const qe = useData((x) => x.settings.quietEnd ?? 0);
  const quietOn = qs !== qe;
  const digest = useData((x) => x.settings.digestMin ?? null);
  const setDigest = (digestMin: number | null) => useData.getState().updateSettings({ digestMin });
  const setQuiet = (patch: { quietStart?: number; quietEnd?: number }) => useData.getState().updateSettings(patch);
  const web = Platform.OS === 'web';
  const status =
    perm === 'granted'
      ? vi ? 'Đã bật thông báo.' : 'Notifications are on.'
      : perm === 'denied'
        ? vi ? 'Thông báo đang bị chặn — hãy bật lại trong cài đặt trình duyệt/hệ điều hành.' : 'Notifications are blocked — enable them in browser/OS settings.'
        : vi ? 'Chưa bật thông báo.' : 'Notifications are not enabled yet.';

  return (
    <View style={{ gap: 8 }}>
      <Txt size="sm" color="textMuted">{status}</Txt>
      <Txt size="sm" color="textMuted">
        {web
          ? vi
            ? 'Trên web, muốn được nhắc cả khi đã đóng Luma thì bật mục bên dưới. Nếu không bật, nhắc việc chỉ hiện khi Luma đang mở.'
            : 'On the web, turn on the option below to be reminded after Luma is closed. Otherwise reminders only show while it is open.'
          : vi
            ? 'Nhắc việc là thông báo cục bộ: hoạt động khi không có mạng, tự đặt lại sau khi khởi động máy.'
            : 'Reminders are local notifications: they work offline and survive restarts.'}
      </Txt>
      <Toggle
        label={vi ? 'Giờ yên lặng (nhắc rơi vào khoảng này sẽ dời đến lúc hết giờ yên lặng)' : 'Quiet hours (reminders inside the window are delayed until it ends)'}
        value={quietOn}
        onChange={(on) => setQuiet(on ? { quietStart: 22 * 60, quietEnd: 7 * 60 } : { quietStart: 0, quietEnd: 0 })}
      />
      {quietOn ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TimeInput label={vi ? 'Từ' : 'From'} value={toHHMM(qs)} onChange={(v) => fromHHMM(v) !== qe && setQuiet({ quietStart: fromHHMM(v) })} />
          <Txt color="textMuted">–</Txt>
          <TimeInput label={vi ? 'Đến' : 'To'} value={toHHMM(qe)} onChange={(v) => fromHHMM(v) !== qs && setQuiet({ quietEnd: fromHHMM(v) })} />
        </View>
      ) : null}
      <Toggle
        label={vi ? 'Tóm tắt buổi sáng (một thông báo gom lịch và việc trong ngày)' : 'Morning summary (one notification with the day’s events and tasks)'}
        value={digest !== null}
        onChange={(on) => setDigest(on ? 7 * 60 : null)}
      />
      {digest !== null ? (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TimeInput label={vi ? 'Giờ gửi tóm tắt' : 'Summary time'} value={toHHMM(digest)} onChange={(v) => setDigest(fromHHMM(v))} />
          <Txt size="sm" color="textMuted" style={{ flex: 1 }}>{vi ? 'Ngày trống thì không gửi. Không bị dời bởi giờ yên lặng.' : 'Nothing is sent on empty days. Quiet hours do not move it.'}</Txt>
        </View>
      ) : null}
      {failed ? <Txt color="danger">{vi ? 'Một số nhắc việc chưa được đặt. Kiểm tra quyền thông báo và báo thức.' : 'Some reminders could not be scheduled. Check notification and alarm permissions.'}</Txt> : null}
      {web ? <PushSection vi={vi} granted={perm === 'granted'} onPermission={() => void reminderPermission().then(setPerm)} /> : null}
      {(perm !== 'granted' && !web) || failed ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="primary"
            label={failed ? (vi ? 'Thử lại' : 'Retry') : (vi ? 'Bật thông báo' : 'Enable notifications')}
            onPress={async () => {
              try {
                setPerm(await requestReminderPermission());
                await replanReminders();
              } catch {
                useReminderStatus.setState({ failed: true });
              }
            }}
          />
        </View>
      ) : null}
      {perm === 'granted' ? <BatteryGuide vi={vi} /> : null}
    </View>
  );
}

/** Web only: reminders while the app is closed (Web Push). */
function PushSection({ vi, granted, onPermission }: { vi: boolean; granted: boolean; onPermission: () => void }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  useEffect(() => {
    void pushState().then(setState);
  }, []);
  if (!state) return null;

  const run = async (job: () => Promise<string | null>) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      const text = await job();
      setNote(text ? { text } : null);
    } catch {
      setNote({ text: vi ? 'Chưa làm được. Kiểm tra mạng rồi thử lại.' : 'That did not work. Check your connection and try again.', bad: true });
    }
    setState(await pushState());
    onPermission();
    setBusy(false);
    void replanReminders().catch(() => {});
  };

  const text: Record<PushState, string> = {
    on: vi ? 'Đang bật: máy này được nhắc cả khi đã đóng Luma.' : 'On: this device is reminded even when Luma is closed.',
    off: vi ? 'Chưa bật nhắc khi đóng app trên máy này.' : 'Reminders while closed are off on this device.',
    needsInstall: vi
      ? 'Để iPhone nhắc khi đóng app: bấm Chia sẻ trong Safari, chọn "Thêm vào MH chính", rồi mở Luma từ màn hình chính và bật ở đây (cần iOS 16.4 trở lên).'
      : 'For reminders on iPhone: tap Share in Safari, choose "Add to Home Screen", then open Luma from there and turn them on here (iOS 16.4 or later).',
    needsSignIn: vi ? 'Đăng nhập để được nhắc cả khi đã đóng Luma.' : 'Sign in to be reminded even when Luma is closed.',
    blocked: vi ? 'Thông báo của Luma đang bị chặn trong cài đặt máy hoặc trình duyệt.' : 'Notifications for Luma are blocked in your device or browser settings.',
    unsupported: vi ? 'Trình duyệt này không hỗ trợ nhắc khi đóng app.' : 'This browser cannot remind you while Luma is closed.',
  };

  return (
    <View style={{ gap: 8 }}>
      <Txt size="sm">{text[state]}</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {state === 'off' || (state === 'needsSignIn' && !granted) ? (
          <Button
            variant="primary"
            label={state === 'off' ? (vi ? 'Bật nhắc khi đóng app' : 'Remind me when closed') : vi ? 'Bật thông báo khi Luma đang mở' : 'Notify while Luma is open'}
            onPress={() =>
              void run(async () => {
                await enablePush();
                return null;
              })
            }
          />
        ) : null}
        {state === 'on' ? (
          <>
            <Button
              label={vi ? 'Gửi thử' : 'Send a test'}
              onPress={() =>
                void run(async () => {
                  await sendTestPush('Luma Calendar', vi ? 'Nhắc việc hoạt động tốt.' : 'Reminders are working.');
                  return vi ? 'Đã gửi. Đóng Luma và chờ khoảng 1 phút.' : 'Sent. Close Luma and wait about a minute.';
                })
              }
            />
            <Button
              label={vi ? 'Tắt' : 'Turn off'}
              onPress={() =>
                void run(async () => {
                  await disablePush();
                  return null;
                })
              }
            />
          </>
        ) : null}
      </View>
      {note ? <Txt size="sm" color={note.bad ? 'danger' : 'textMuted'}>{note.text}</Txt> : null}
    </View>
  );
}
