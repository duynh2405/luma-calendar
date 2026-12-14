/**
 * Version badge (bottom-right corner, all platforms) + in-app update prompt (native, via expo-updates).
 * Update flow: check on start and every 30 min → download in background → popup "Cập nhật ngay / Để sau".
 * "Để sau" shrinks the popup to a small pill that stays on screen; tapping it reopens the popup.
 */
import * as Updates from 'expo-updates';
import { useEffect, useState } from 'react';
import { Platform, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLocale } from '@/i18n';
import { Button, Txt } from '@/ui/primitives';
import { useTheme } from '@/ui/theme';

// Read the number straight from app.json: the copy behind expo-constants can be stale (bundler cache).
import app from '../../../app.json';

const CHECK_EVERY_MS = 30 * 60_000;

export function versionLabel(): string {
  const v = app.expo.version;
  if (Platform.OS === 'web' || !Updates.isEnabled) return `v${v}`;
  // Over-the-air bundle id (short) or "gốc" when running the bundle shipped inside the APK.
  const tag = Updates.isEmbeddedLaunch ? 'apk' : (Updates.updateId ?? '').slice(0, 6);
  return `v${v} · ${tag}`;
}

export function AppInfo() {
  const t = useTheme();
  const vi = useLocale() === 'vi';
  const { isUpdatePending } = Updates.useUpdates();
  const [minimized, setMinimized] = useState(false);
  const phone = useWindowDimensions().width < 768;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!Updates.isEnabled) return;
    const run = async () => {
      try {
        const r = await Updates.checkForUpdateAsync();
        if (r.isAvailable) await Updates.fetchUpdateAsync();
      } catch {
        // offline or server unreachable: try again next time
      }
    };
    void run();
    const id = setInterval(() => void run(), CHECK_EVERY_MS);
    return () => clearInterval(id);
  }, []);

  const pending = Updates.isEnabled && isUpdatePending;

  return (
    <>
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 8, left: 8, bottom: phone ? 68 + insets.bottom : 6, alignItems: phone ? 'flex-start' : 'flex-end', gap: 8 }}>
      {pending && !minimized ? (
        <View
          style={{
            alignSelf: 'center',
            width: 320,
            maxWidth: '100%',
            gap: 10,
            padding: 16,
            borderRadius: 14,
            backgroundColor: t.surface,
            borderWidth: 1,
            borderColor: t.border,
            marginBottom: 24,
          }}
        >
          <Txt weight="semibold">{vi ? 'Có phiên bản mới' : 'A new version is ready'}</Txt>
          <Txt size="sm" color="textMuted">
            {vi ? 'Đã tải xong. Cập nhật ngay hoặc để sau — dữ liệu của bạn được giữ nguyên.' : 'Downloaded. Update now or later — your data is kept.'}
          </Txt>
          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
            <Button label={vi ? 'Để sau' : 'Later'} onPress={() => setMinimized(true)} />
            <Button variant="primary" label={vi ? 'Cập nhật ngay' : 'Update now'} onPress={() => void Updates.reloadAsync()} />
          </View>
        </View>
      ) : null}
      {pending && minimized ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setMinimized(false)}
          style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: t.accent }}
        >
          <Txt size="sm" weight="semibold" color="accentText">{vi ? 'Có bản mới · cập nhật' : 'Update ready'}</Txt>
        </Pressable>
      ) : null}
    </View>
    {/* Tiny and faint, in the very corner under everything else; it never takes a tap. */}
    {(__DEV__ || Updates.channel === 'preview') ? (
      <View pointerEvents="none" style={{ position: 'absolute', bottom: insets.bottom, left: phone ? 3 : undefined, right: phone ? undefined : 4 }}>
        <Txt allowFontScaling={false} color="textMuted" style={{ fontSize: 8, lineHeight: 9, opacity: 0.6 }}>
          {versionLabel()}
        </Txt>
      </View>
    ) : null}
    </>
  );
}
