/** Steps that keep reminders on time, by phone maker. Menu names differ slightly between system versions. */
type Locale = 'vi' | 'en';

const MAKERS: { match: RegExp; steps: Record<Locale, string[]> }[] = [
  {
    match: /samsung/i,
    steps: {
      vi: [
        'Mở cài đặt của Luma → Pin → chọn "Không hạn chế".',
        'Cài đặt máy → Pin → Giới hạn sử dụng trong nền: bỏ Luma khỏi "Ứng dụng ngủ" và "Ứng dụng ngủ sâu", thêm vào "Ứng dụng không bao giờ ngủ".',
      ],
      en: [
        'Open Luma settings → Battery → choose "Unrestricted".',
        'Phone Settings → Battery → Background usage limits: remove Luma from "Sleeping" and "Deep sleeping apps", add it to "Never sleeping apps".',
      ],
    },
  },
  {
    match: /xiaomi|redmi|poco/i,
    steps: {
      vi: [
        'Mở cài đặt của Luma → bật "Tự khởi chạy".',
        'Cũng ở đó → Tiết kiệm pin → chọn "Không hạn chế".',
        'Mở màn hình đa nhiệm, giữ vào Luma và bấm biểu tượng khóa.',
      ],
      en: [
        'Open Luma settings → turn on "Autostart".',
        'In the same place → Battery saver → choose "No restrictions".',
        'Open recent apps, hold Luma and tap the lock icon.',
      ],
    },
  },
  {
    match: /oppo|realme|oneplus/i,
    steps: {
      vi: [
        'Mở cài đặt của Luma → Sử dụng pin → bật "Cho phép hoạt động trong nền" và "Cho phép tự khởi chạy".',
        'Mở màn hình đa nhiệm, bấm dấu ba chấm ở Luma và chọn "Khóa".',
      ],
      en: [
        'Open Luma settings → Battery usage → turn on "Allow background activity" and "Allow auto launch".',
        'Open recent apps, tap the three dots on Luma and choose "Lock".',
      ],
    },
  },
  {
    match: /vivo|iqoo/i,
    steps: {
      vi: ['Cài đặt máy → Pin → Quản lý tiêu thụ điện trong nền → Luma → cho phép.', 'Mở cài đặt của Luma → Quyền → bật "Tự khởi động".'],
      en: ['Phone Settings → Battery → Background power consumption management → Luma → allow.', 'Open Luma settings → Permissions → turn on "Autostart".'],
    },
  },
  {
    match: /huawei|honor/i,
    steps: {
      vi: ['Cài đặt máy → Pin → Khởi chạy ứng dụng → Luma: tắt "Quản lý tự động", rồi bật cả ba mục bên trong.'],
      en: ['Phone Settings → Battery → App launch → Luma: turn off "Manage automatically", then turn on all three options.'],
    },
  },
];

const GENERAL: Record<Locale, string[]> = {
  vi: ['Mở cài đặt của Luma → Pin (hoặc Mức sử dụng pin) → chọn "Không hạn chế".'],
  en: ['Open Luma settings → Battery (or Battery usage) → choose "Unrestricted".'],
};
const LAST: Record<Locale, string[]> = {
  vi: ['Bấm "Quyền báo thức" bên dưới (nếu có) và cho phép Luma, để nhắc đúng phút.', 'Quay lại đây và bấm Gửi thử lần nữa.'],
  en: ['Tap "Alarm permission" below (if shown) and allow Luma, so reminders are on the minute.', 'Come back here and send the test again.'],
};

export function batterySteps(maker: string | null, locale: Locale): string[] {
  const found = MAKERS.find((m) => m.match.test(maker ?? ''));
  return [...(found?.steps ?? GENERAL)[locale], ...LAST[locale]];
}
