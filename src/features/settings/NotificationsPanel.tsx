import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';

import { useLocale } from '@/i18n';
import { type Permission, reminderPermission, requestReminderPermission } from '@/notifications/scheduler';
import { replanReminders } from '@/notifications/start';
import { useData } from '@/data/store';
import { TimeInput } from '@/ui/DateTimeInputs';
import { Button, Toggle, Txt } from '@/ui/primitives';

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromHHMM = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));

export function NotificationsPanel() {
  const vi = useLocale() === 'vi';
  const [perm, setPerm] = useState<Permission | null>(null);
  useEffect(() => {
    void reminderPermission().then(setPerm);
  }, []);

  const qs = useData((x) => x.settings.quietStart ?? 0);
  const qe = useData((x) => x.settings.quietEnd ?? 0);
  const quietOn = qs !== qe;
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
            ? 'Trên web, nhắc việc chỉ hiện khi Luma đang mở trong trình duyệt. Bản Android sẽ nhắc cả khi đóng app.'
            : 'On the web, reminders only show while Luma is open. The Android app reminds you even when closed.'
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
      {perm !== 'granted' ? (
        <View style={{ flexDirection: 'row' }}>
          <Button
            variant="primary"
            label={vi ? 'Bật thông báo' : 'Enable notifications'}
            onPress={async () => {
              setPerm(await requestReminderPermission());
              void replanReminders();
            }}
          />
        </View>
      ) : null}
    </View>
  );
}
