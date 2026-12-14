/**
 * Android only: phones that save battery aggressively stop or delay reminders of closed apps.
 * Shows the steps for this phone's maker, opens the right system screens, and sends a test.
 */
import * as Device from 'expo-device';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import { sendTestReminder } from '@/notifications/scheduler';
import { Button, Txt } from '@/ui/primitives';

import { batterySteps } from './battery-steps';

export function BatteryGuide({ vi }: { vi: boolean }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (Platform.OS !== 'android') return null;

  // Some makers remove these screens; the app's own settings page always exists.
  const go = (action: string) => void Linking.sendIntent(action).catch(() => Linking.openSettings());
  const test = async () => {
    try {
      await sendTestReminder('Luma Calendar', vi ? 'Nhắc việc hoạt động tốt.' : 'Reminders are working.');
      setNote(vi ? 'Đã hẹn. Đóng Luma, tắt màn hình và chờ 1 phút.' : 'Scheduled. Close Luma, turn the screen off and wait a minute.');
    } catch {
      setNote(vi ? 'Chưa hẹn được. Kiểm tra quyền thông báo.' : 'Could not schedule it. Check the notification permission.');
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <Txt size="sm" color="textMuted">
        {vi
          ? 'Một số máy tắt app để tiết kiệm pin, khiến nhắc việc đến trễ hoặc không đến. Bấm Gửi thử; nếu sau 1 phút không thấy gì thì làm theo hướng dẫn.'
          : 'Some phones stop apps to save battery, so reminders come late or not at all. Send a test; if nothing arrives in a minute, follow the guide.'}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label={vi ? 'Gửi thử' : 'Send a test'} onPress={() => void test()} />
        <Button label={open ? (vi ? 'Ẩn hướng dẫn' : 'Hide guide') : vi ? 'Hướng dẫn nhắc đúng giờ' : 'Guide: reminders on time'} onPress={() => setOpen(!open)} />
      </View>
      {note ? <Txt size="sm" color="textMuted">{note}</Txt> : null}
      {open ? (
        <View style={{ gap: 8 }}>
          {batterySteps(Device.manufacturer, vi ? 'vi' : 'en').map((step, i) => (
            <Txt key={step} size="sm">{`${i + 1}. ${step}`}</Txt>
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button label={vi ? 'Mở cài đặt của Luma' : 'Open Luma settings'} onPress={() => void Linking.openSettings()} />
            <Button label={vi ? 'Danh sách tối ưu pin' : 'Battery optimization list'} onPress={() => go('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS')} />
            {Number(Platform.Version) >= 31 ? (
              <Button label={vi ? 'Quyền báo thức' : 'Alarm permission'} onPress={() => go('android.settings.REQUEST_SCHEDULE_EXACT_ALARM')} />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}
