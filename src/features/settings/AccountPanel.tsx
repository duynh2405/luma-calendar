import { useState } from 'react';
import { View } from 'react-native';

import { useData } from '@/data/store';
import { useSync } from '@/sync/service';
import { Button, Field, Txt } from '@/ui/primitives';

import { DeleteAccount } from './DeleteAccount';

/** Account + sync status. Sign-in is by one-time code sent to the email (no password to store). */
export function AccountPanel() {
  const vi = useData((s) => s.settings.locale) === 'vi';
  const { status, email: signedEmail, lastSyncAt, error, configured } = useSync();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (!configured) {
    return (
      <Txt size="sm" color="textMuted">
        {vi ? 'Chưa cấu hình máy chủ đồng bộ.' : 'Sync server is not configured.'}
      </Txt>
    );
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (status !== 'signedOut') {
    const label =
      status === 'syncing'
        ? vi ? 'Đang đồng bộ…' : 'Syncing…'
        : status === 'error'
          ? error === 'offline'
            ? vi ? 'Đang offline — sẽ tự đồng bộ khi có mạng' : 'Offline — will sync when back online'
            : `${vi ? 'Lỗi đồng bộ' : 'Sync error'}: ${error}`
          : lastSyncAt
            ? `${vi ? 'Đã đồng bộ lúc' : 'Synced at'} ${new Date(lastSyncAt).toLocaleTimeString(vi ? 'vi-VN' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}`
            : vi ? 'Chưa đồng bộ' : 'Not synced yet';
    return (
      <View style={{ gap: 10 }}>
        <Txt weight="medium">{signedEmail}</Txt>
        {msg ? <Txt color="danger">{msg}</Txt> : null}
        <Txt size="sm" color={status === 'error' && error !== 'offline' ? 'danger' : 'textMuted'}>
          {label}
        </Txt>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" label={vi ? 'Đồng bộ ngay' : 'Sync now'} disabled={status === 'syncing'} onPress={() => void useSync.getState().syncNow()} />
          <Button size="sm" label={vi ? 'Đăng xuất' : 'Sign out'} disabled={busy} onPress={() => void run(() => useSync.getState().signOut())} />
        </View>
        <DeleteAccount />
      </View>
    );
  }

  return (
    <View style={{ gap: 10, maxWidth: 360 }}>
      <Txt size="sm" color="textMuted">
        {vi
          ? 'Đăng nhập sẽ mở lịch riêng của tài khoản. Lịch khách vẫn ở máy và hiện lại khi đăng xuất.'
          : 'Signing in opens a separate calendar. Your guest data stays on this device and returns after sign-out.'}
      </Txt>
      <Button
        variant="primary"
        label={vi ? 'Đăng nhập bằng Google' : 'Sign in with Google'}
        disabled={busy}
        onPress={() => void run(() => useSync.getState().signInWithGoogle())}
      />
      <Txt size="sm" color="textMuted">{vi ? 'hoặc dùng mã gửi qua email:' : 'or use an email code:'}</Txt>
      <Field
        placeholder="email@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!sent}
      />
      {sent ? (
        <Field
          placeholder={vi ? 'Mã trong email' : 'Code from email'}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          onSubmitEditing={() => void run(() => useSync.getState().verifyCode(email.trim(), code.trim()))}
        />
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {sent ? (
          <>
            <Button
              size="sm"
              variant="primary"
              label={vi ? 'Xác nhận' : 'Verify'}
              disabled={busy || code.trim().length < 6}
              onPress={() => void run(() => useSync.getState().verifyCode(email.trim(), code.trim()))}
            />
            <Button size="sm" label={vi ? 'Đổi email' : 'Change email'} onPress={() => { setSent(false); setCode(''); }} />
          </>
        ) : (
          <Button
            size="sm"
            variant="primary"
            label={vi ? 'Gửi mã' : 'Send code'}
            disabled={busy || !email.includes('@')}
            onPress={() => void run(async () => { await useSync.getState().sendCode(email.trim()); setSent(true); })}
          />
        )}
      </View>
      {msg ? <Txt size="sm" color="danger">{msg}</Txt> : null}
    </View>
  );
}
