import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { runAutoBackup } from '@/data/autobackup';
import { AppInfo } from '@/features/appinfo/AppInfo';
import { startFeedRefresh } from '@/data/icsfeeds';
import { startReminders } from '@/notifications/start';
import { prepareProfile, useSync } from '@/sync/service';
import { flushWrites, useData } from '@/data/store';
import { useTheme } from '@/ui/theme';

SplashScreen.preventAutoHideAsync();

let booting = false;
async function boot() {
  if (booting) return;
  booting = true;
  try {
    await prepareProfile();
    await useData.getState().init();
  } catch (err) {
    booting = false;
    useData.setState({ storageError: String(err) });
    return;
  }
  void runAutoBackup().catch(() => console.warn('Backup failed'));
  startFeedRefresh();
  startReminders();
  void useSync.getState().start().catch(() => useSync.setState({ status: 'error', error: 'offline' }));
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
  });
  const loaded = useData((s) => s.loaded);
  const t = useTheme();

  const error = useData(s => s.storageError);
  const vi = useData(s => s.settings.locale === 'vi');
  useEffect(() => { void boot(); }, []);

  useEffect(() => {
    if (fontsLoaded && (loaded || error)) void SplashScreen.hideAsync();
  }, [fontsLoaded, loaded, error]);

  if (!fontsLoaded || (!loaded && !error)) return <View style={{ flex: 1, backgroundColor: t.bg }} />;

  return (
    <SafeAreaProvider>
      <StatusBar style={t.scheme === 'dark' ? 'light' : 'dark'} />
      {error ? (
        <Pressable accessibilityRole="button" style={{ padding: 18, paddingTop: 48, backgroundColor: t.dangerSoft }}
          onPress={() => loaded ? void flushWrites().catch(() => {}) : void boot()}>
          <Text style={{ color: t.danger }}>{loaded
            ? (vi ? 'Chưa lưu được. Giữ ứng dụng mở và chạm để thử lại.' : 'Unsaved changes. Keep the app open and tap to retry.')
            : (vi ? 'Không đọc được dữ liệu. Chạm để thử lại.' : 'Could not load data. Tap to retry.')}</Text>
        </Pressable>
      ) : null}
      {loaded ? <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: t.bg } }} /> : null}
      {loaded ? <AppInfo /> : null}
    </SafeAreaProvider>
  );
}
