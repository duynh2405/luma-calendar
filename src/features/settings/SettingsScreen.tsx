import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Settings } from '@/core/model/types';
import { deviceTimeZone } from '@/core/time/zone';
import { fileIoSupported, pickTextFile, saveTextFile } from '@/data/file-io';
import { useData } from '@/data/store';
import { useT } from '@/i18n';
import { TimeInput } from '@/ui/DateTimeInputs';
import { Button, Divider, Field, IconButton, Segmented, Toggle, Txt } from '@/ui/primitives';
import { space, useTheme } from '@/ui/theme';

import { safely } from '../calendar/actions';
import { Toast } from '../calendar/Toast';
import { AccountPanel } from './AccountPanel';
import { BackupPanel } from './BackupPanel';
import { FeedsPanel } from './FeedsPanel';
import { NotificationsPanel } from './NotificationsPanel';
import { importIcsText } from './ics-import';
import { useUi } from '../calendar/ui-store';

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromHHMM = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));

function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function SettingsScreen() {
  const t = useTheme();
  const T = useT();
  const insets = useSafeAreaInsets();
  const s = useData((st) => st.settings);
  const set = (patch: Partial<Settings>) => useData.getState().updateSettings(patch);
  const [tzText, setTzText] = useState(s.timeZone);
  const [tzError, setTzError] = useState<string | null>(null);

  async function doExport() {
    const backup = useData.getState().exportBackup();
    const stamp = backup.exportedAt.slice(0, 10);
    try {
      await saveTextFile(`luma-calendar-${stamp}.json`, JSON.stringify(backup, null, 2));
    } catch (e) {
      useUi.getState().showToast(String(e));
    }
  }

  async function doImport() {
    let text: string | null = null;
    try {
      text = await pickTextFile();
    } catch (e) {
      useUi.getState().showToast(String(e));
      return;
    }
    if (!text) return;
    const stats = safely(() => useData.getState().importBackup(text));
    if (stats) useUi.getState().showToast(T('importDone', stats), stats.added + stats.updated > 0);
    else useUi.getState().showToast(T('importFailed'));
  }

  async function doImportIcs() {
    let text: string | null = null;
    try {
      text = await pickTextFile('text/calendar,.ics');
    } catch (e) {
      useUi.getState().showToast(String(e));
      return;
    }
    if (!text) return;
    const r = safely(() => importIcsText(text, 'ICS'));
    const vi = s.locale === 'vi';
    if (r && r.parsed.events > 0)
      useUi.getState().showToast(
        vi
          ? `Đã nhập ${r.parsed.events} sự kiện vào lịch "${r.name}" (${r.parsed.recurring} lặp lại${r.parsed.approximated ? `, ${r.parsed.approximated} xấp xỉ` : ''}, bỏ qua ${r.parsed.skipped})`
          : `Imported ${r.parsed.events} events into "${r.name}"`,
        true,
      );
    else useUi.getState().showToast(vi ? 'Không đọc được sự kiện nào từ file .ics' : 'No events found in .ics file');
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <View style={[styles.header, { borderBottomColor: t.border }]}>
        <IconButton icon={ArrowLeft} title={T('back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/calendar'))} />
        <Txt size="xl" weight="semibold">
          {T('settings')}
        </Txt>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Section title={T('general')}>
          <Row label={T('language')}>
            <Segmented
              value={s.locale}
              onChange={(locale) => set({ locale })}
              options={[
                { value: 'vi', label: 'Tiếng Việt' },
                { value: 'en', label: 'English' },
              ]}
            />
          </Row>
          <Row label={T('theme')}>
            <Segmented
              value={s.theme}
              onChange={(theme) => set({ theme })}
              options={[
                { value: 'system', label: T('themeSystem') },
                { value: 'light', label: T('themeLight') },
                { value: 'dark', label: T('themeDark') },
              ]}
            />
          </Row>
          <Row label={T('timeZone')}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <View style={{ width: 220 }}>
                <Field
                  value={tzText}
                  onChangeText={(v) => {
                    setTzText(v);
                    setTzError(null);
                  }}
                  onBlur={() => {
                    if (isValidTimeZone(tzText)) set({ timeZone: tzText });
                    else setTzError(T('err.invalid-date'));
                  }}
                  error={tzError}
                  autoCapitalize="none"
                />
              </View>
              <Button
                size="sm"
                label={deviceTimeZone()}
                onPress={() => {
                  setTzText(deviceTimeZone());
                  set({ timeZone: deviceTimeZone() });
                }}
              />
            </View>
          </Row>
        </Section>

        <Section title={T('calendar')}>
          <Row label={T('weekStart')}>
            <Segmented
              value={s.weekStart}
              onChange={(weekStart) => set({ weekStart })}
              options={[
                { value: 1, label: s.locale === 'vi' ? 'Thứ Hai' : 'Monday' },
                { value: 0, label: s.locale === 'vi' ? 'Chủ Nhật' : 'Sunday' },
                { value: 6, label: s.locale === 'vi' ? 'Thứ Bảy' : 'Saturday' },
              ]}
            />
          </Row>
          <Row label={T('timeFormat')}>
            <Segmented
              value={s.timeFormat}
              onChange={(timeFormat) => set({ timeFormat })}
              options={[
                { value: '24h', label: '24h' },
                { value: '12h', label: '12h' },
              ]}
            />
          </Row>
          <Row label={T('workHours')}>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TimeInput label={T('start')} value={toHHMM(s.workStart)} onChange={(v) => fromHHMM(v) < s.workEnd && set({ workStart: fromHHMM(v) })} />
              <Txt color="textMuted">–</Txt>
              <TimeInput label={T('end')} value={toHHMM(s.workEnd)} onChange={(v) => fromHHMM(v) > s.workStart && set({ workEnd: fromHHMM(v) })} />
            </View>
          </Row>
          <Row label={T('defaultView')}>
            <Segmented
              value={s.defaultView}
              onChange={(defaultView) => set({ defaultView })}
              options={[
                { value: 'day', label: T('viewDay') },
                { value: '3day', label: T('view3day') },
                { value: 'week', label: T('viewWeek') },
                { value: 'month', label: T('viewMonth') },
                { value: 'agenda', label: T('viewAgenda') },
              ]}
            />
          </Row>
          <Row label={T('defaultDuration')}>
            <Segmented
              value={s.defaultDurationMin}
              onChange={(defaultDurationMin) => set({ defaultDurationMin })}
              options={[30, 60, 90, 120].map((m) => ({ value: m, label: `${m} ${T('minutes')}` }))}
            />
          </Row>
          <Toggle label={T('showWeekends')} value={s.showWeekends} onChange={(showWeekends) => set({ showWeekends })} />
          <Toggle label={T('showLunar')} value={s.showLunar} onChange={(showLunar) => set({ showLunar })} />
          <Toggle label={T('showHolidays')} value={s.showHolidays} onChange={(showHolidays) => set({ showHolidays })} />
        </Section>

        <Section title={s.locale === 'vi' ? 'Tài khoản & đồng bộ' : 'Account & sync'}>
          <AccountPanel />
        </Section>

        <Section title={T('data')}>
          {fileIoSupported ? (
            <>
              <Txt size="sm" color="textMuted">
                {T('dataNote')}
              </Txt>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Button label={T('exportJson')} onPress={doExport} />
                <Button label={T('importJson')} onPress={doImport} />
                <Button label={s.locale === 'vi' ? 'Nhập lịch .ics (Google, Apple, Outlook…)' : 'Import .ics'} onPress={doImportIcs} />
              </View>
            </>
          ) : (
            <Txt size="sm" color="textMuted">
              {s.locale === 'vi'
                ? 'Xuất/nhập file JSON và .ics chưa có trên điện thoại (sẽ làm sau). Dùng bản web để xuất/nhập; đăng nhập tài khoản để đồng bộ dữ liệu; có thể khôi phục từ các bản sao lưu tự động bên dưới.'
                : 'JSON and .ics file export/import are not available on mobile yet. Use the web app for files, sign in to sync, or restore from the automatic backups below.'}
            </Txt>
          )}
        </Section>

        <Section title={s.locale === 'vi' ? 'Thông báo nhắc việc' : 'Reminders'}>
          <NotificationsPanel />
        </Section>

        <Section title={s.locale === 'vi' ? 'Đăng ký lịch từ link (ICS)' : 'Calendar subscriptions (ICS)'}>
          <FeedsPanel />
        </Section>

        <Section title={s.locale === 'vi' ? 'Sao lưu tự động' : 'Automatic backups'}>
          <BackupPanel />
        </Section>

        <Section title={T('shortcuts')}>
          {[
            ['C', s.locale === 'vi' ? 'Tạo sự kiện' : 'Create event'],
            ['T', T('today')],
            ['D / X / W / M / A', `${T('viewDay')} / ${T('view3day')} / ${T('viewWeek')} / ${T('viewMonth')} / ${T('viewAgenda')}`],
            ['J / K  ·  ← →', `${T('next')} / ${T('prev')}`],
            ['Ctrl + Z', T('undo')],
            ['Delete', s.locale === 'vi' ? 'Xóa sự kiện đang mở' : 'Delete open event'],
            ['Esc', T('close')],
          ].map(([k, v]) => (
            <View key={k} style={{ flexDirection: 'row', gap: 12 }}>
              <Txt size="sm" weight="semibold" style={{ width: 140 }}>
                {k}
              </Txt>
              <Txt size="sm" color="textMuted">
                {v}
              </Txt>
            </View>
          ))}
        </Section>
      </ScrollView>
      <Toast />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <Txt size="sm" weight="semibold" color="textMuted" style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {title}
      </Txt>
      {children}
      <Divider />
    </View>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Txt style={{ width: 180 }}>{label}</Txt>
      <View style={{ flex: 1, minWidth: 240, alignItems: 'flex-start' }}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 56, paddingHorizontal: space.md, borderBottomWidth: 1 },
  content: { padding: space.xl, gap: space.xl, maxWidth: 760, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
});
