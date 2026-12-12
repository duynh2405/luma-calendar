import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/i18n';
import { deleteAccount } from '@/sync/deleteAccount';
import { Button, Txt } from '@/ui/primitives';

/** Two-step account deletion: the first tap only reveals what will happen. */
export function DeleteAccount() {
  const T = useT();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await deleteAccount();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  if (!confirming) {
    return <Button size="sm" variant="danger" label={T('deleteAccount')} onPress={() => setConfirming(true)} />;
  }
  return (
    <View style={{ gap: 8 }}>
      <Txt size="sm" color="danger" weight="medium">{T('deleteAccountWarn')}</Txt>
      {error ? <Txt size="sm" color="danger">{T('deleteAccountFailed', { msg: error })}</Txt> : null}
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button size="sm" variant="danger" label={T('deleteAccountConfirm')} disabled={busy} onPress={() => void confirm()} />
        <Button size="sm" label={T('cancel')} disabled={busy} onPress={() => { setConfirming(false); setError(null); }} />
      </View>
    </View>
  );
}
