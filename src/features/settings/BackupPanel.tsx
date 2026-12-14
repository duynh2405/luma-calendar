import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { listBackups, readBackup, runAutoBackup } from '@/data/autobackup';
import { fileIoSupported, saveTextFile } from '@/data/file-io';
import { useData } from '@/data/store';
import { useT } from '@/i18n';
import { Button, Txt } from '@/ui/primitives';

import { useUi } from '../calendar/ui-store';

/** Automatic daily backups (last 7): restore (merge by updatedAt) or download. */
export function BackupPanel() {
  const T = useT();
  const [items, setItems] = useState<{ day: string; bytes: number }[]>([]);
  const refresh = useCallback(() => void listBackups().then(setItems), []);
  useEffect(() => {
    void runAutoBackup().then(refresh);
  }, [refresh]);

  async function restore(day: string) {
    const text = await readBackup(day);
    if (!text) return;
    try {
      const st = useData.getState().importBackup(text);
      useUi.getState().showToast(T('backupRestored', { added: st.added, updated: st.updated }), true);
    } catch {
      useUi.getState().showToast(T('backupRestoreFailed'));
    }
  }
  async function download(day: string) {
    try {
      const text = await readBackup(day);
      if (text) await saveTextFile(`luma-calendar-${day.replaceAll(':', '-')}.json`, text);
    } catch {
      useUi.getState().showToast(T('backupDownloadFailed'));
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <Txt size="sm" color="textMuted">
        {T('backupIntro')}
      </Txt>
      {items.length === 0 ? (
        <Txt size="sm" color="textFaint">
          {T('backupNone')}
        </Txt>
      ) : (
        items.map((b) => (
          <View key={b.day} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt style={{ flex: 1 }}>
              {b.day} · {Math.max(1, Math.round(b.bytes / 1024))} KB
            </Txt>
            <Button size="sm" label={T('backupRestore')} onPress={() => restore(b.day)} />
            {fileIoSupported ? <Button size="sm" label={T('backupDownload')} onPress={() => download(b.day)} /> : null}
          </View>
        ))
      )}
    </View>
  );
}
