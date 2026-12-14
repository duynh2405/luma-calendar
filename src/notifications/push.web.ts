/**
 * Web Push: reminders while the app is closed. The browser gives an address (subscription) which the server
 * stores for the signed-in account. On iPhone this only exists in the app added to the Home Screen (iOS 16.4+).
 */
import { profileId } from '@/data/profile';
import { supabase } from '@/sync/supabase';

import { uploadQueue } from './push-queue';

export type PushState = 'on' | 'off' | 'needsInstall' | 'needsSignIn' | 'blocked' | 'unsupported';

const supported = () => typeof Notification !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;

function iosNotInstalled(): boolean {
  // iPadOS reports itself as a Mac with a touch screen.
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return ios && !window.matchMedia('(display-mode: standalone)').matches;
}

async function subscription(): Promise<PushSubscription | null> {
  if (!supported()) return null;
  const worker = await navigator.serviceWorker.getRegistration();
  return (await worker?.pushManager.getSubscription()) ?? null;
}

async function call(fn: string, args: Record<string, unknown>) {
  if (!supabase) throw new Error('off');
  const session = (await supabase.auth.getSession()).data.session;
  if (!session || session.user.id !== profileId) throw new Error('signed-out');
  const { error } = await supabase.rpc(fn, args);
  if (error) throw new Error(error.message);
}

async function save(sub: PushSubscription) {
  const { endpoint, keys } = sub.toJSON();
  await call('save_push_subscription', { p_endpoint: endpoint, p_p256dh: keys?.p256dh, p_auth: keys?.auth });
}

export async function pushState(): Promise<PushState> {
  if (!supabase) return 'unsupported';
  if (iosNotInstalled()) return 'needsInstall';
  if (!supported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  if (!profileId) return 'needsSignIn';
  return Notification.permission === 'granted' && (await subscription()) ? 'on' : 'off';
}

/** Call from a tap: browsers only ask for permission in response to one. */
export async function enablePush(): Promise<PushState> {
  const permission = supported() ? await Notification.requestPermission() : 'denied';
  if (permission !== 'granted') return pushState();
  const state = await pushState();
  if (state !== 'off' && state !== 'on') return state;
  const { data, error } = await supabase!.functions.invoke('push', { body: { action: 'key' } });
  if (error || !data?.key) throw new Error(error?.message ?? 'no-key');
  const worker = await navigator.serviceWorker.getRegistration();
  if (!worker?.active) throw new Error('no-worker'); // development server: the worker only runs on a real domain
  const options = { userVisibleOnly: true, applicationServerKey: data.key as string };
  let sub: PushSubscription;
  try {
    sub = await worker.pushManager.subscribe(options);
  } catch (e) {
    // An old subscription made with another server key blocks the new one.
    const old = await worker.pushManager.getSubscription();
    if (!old) throw e;
    await old.unsubscribe();
    sub = await worker.pushManager.subscribe(options);
  }
  try {
    await save(sub);
  } catch (e) {
    await sub.unsubscribe().catch(() => {}); // never show "on" for an address the server does not have
    throw e;
  }
  await uploadQueue(true);
  return 'on';
}

/** Also used when signing out: this browser must stop getting the account's reminders, even offline. */
export async function disablePush(): Promise<void> {
  const sub = await subscription();
  if (!sub) return;
  await call('delete_push_subscription', { p_endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe();
}

/** On start: the address may have changed, or the account may be signed out since last time. */
export async function refreshPush(): Promise<void> {
  const sub = await subscription();
  if (!sub) return;
  if (profileId) await save(sub);
  else await sub.unsubscribe();
}

export async function sendTestPush(title: string, body: string): Promise<void> {
  await call('queue_test_push', { p_title: title, p_body: body });
}
