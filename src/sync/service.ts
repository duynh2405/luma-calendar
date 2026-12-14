/**
 * Sync service: account (email one-time code), automatic and manual sync, status for the UI.
 * Local data is always the source the UI reads; sync only reconciles it with the server in the background.
 */
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { create } from 'zustand';

import { emptyMeta, type Kind, type Rec, runSync, type Snapshot, type SyncMeta } from '@/core/sync/engine';
import { SYNCED_SETTINGS, flushWrites, useData } from '@/data/store';
import { openProfile, profileId, recordStorage } from '@/data/profile';
import { reloadAppAsync } from 'expo';
import { disablePush, refreshPush } from '@/notifications/push';
import { queueSynced } from '@/notifications/push-queue';
import { stopReminders } from '@/notifications/start';

import { remoteFor, supabase, syncConfigured } from './supabase';

const META_KEY = 'sync:meta';

export type SyncStatus = 'off' | 'signedOut' | 'idle' | 'syncing' | 'error';

interface SyncState {
  status: SyncStatus;
  email: string | null;
  lastSyncAt: string | null;
  error: string | null;
  configured: boolean;
  start(): Promise<void>;
  sendCode(email: string): Promise<void>;
  verifyCode(email: string, code: string): Promise<void>;
  /** Web: redirects away and comes back signed in. Android/iOS: in-app browser, resolves when done. */
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;
  syncNow(): Promise<void>;
}

let meta: SyncMeta & { userId?: string } = emptyMeta();
let timer: ReturnType<typeof setTimeout> | null = null;
let switching = false;
export async function prepareProfile() {
  const session = await supabase?.auth.getSession();
  if (session?.error) throw session.error;
  await openProfile(session?.data.session?.user.id ?? null);
}

async function restart() {
  if (switching) return;
  switching = true;
  if (timer) clearTimeout(timer);
  try {
    await flushWrites();
    await stopReminders();
    if (Platform.OS === 'web') window.location.reload();
    else await reloadAppAsync();
  } catch (error) {
    switching = false;
    throw error;
  }
}
let running = false;
let again = false;

function snapshot(): Snapshot {
  const s = useData.getState();
  const settings: Record<string, Rec> = {};
  if (s.settings.updatedAt) {
    const rec: Rec = { id: 'main', updatedAt: s.settings.updatedAt, deletedAt: null };
    for (const k of SYNCED_SETTINGS) rec[k] = s.settings[k];
    settings.main = rec;
  }
  return { calendar: s.calendars, event: s.events, task: s.tasks, settings } as unknown as Snapshot;
}

function apply(ch: Partial<Record<Kind, Rec[]>>) {
  useData.getState().applyRemote({
    calendars: ch.calendar as never,
    events: ch.event as never,
    tasks: ch.task as never,
    settings: ch.settings?.[ch.settings.length - 1],
  });
}

async function loadMeta() {
  const all = await recordStorage.loadAll();
  meta = (all[META_KEY] as typeof meta | undefined) ?? emptyMeta();
}

const friendly = (err: unknown) => {
  const m = err instanceof Error ? err.message : String(err);
  return /fetch|network|offline/i.test(m) ? 'offline' : m;
};

export const useSync = create<SyncState>((set, get) => {
  async function run() {
    if (switching || !supabase || get().status === 'signedOut' || get().status === 'off') return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    set({ status: 'syncing', error: null });
    try {
      const session = (await supabase.auth.getSession()).data.session;
      if (!session || session.user.id !== profileId || profileId !== meta.userId) throw new Error('Session changed');
      await flushWrites();
      const next: typeof meta = { ...meta, recs: { ...meta.recs } };
      await runSync({ snapshot, apply, remote: remoteFor(session.access_token) }, next);
      await flushWrites();
      if (switching) return;
      await recordStorage.putMany([[META_KEY, next]]);
      meta = next;
      set({ status: 'idle', lastSyncAt: new Date().toISOString() });
      queueSynced();
    } catch (err) {
      set({ status: 'error', error: friendly(err) });
    } finally {
      running = false;
      if (again) {
        again = false;
        schedule(500);
      }
    }
  }

  function schedule(ms: number) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void run(), ms);
  }

  /** Bind to a signed-in session; a different account starts with a fresh sync state. */
  async function bind(userId: string, email: string | null) {
    if (userId !== profileId) return restart();
    await loadMeta();
    if (meta.userId !== userId) meta = { ...emptyMeta(), userId };
    set({ status: 'idle', email, error: null });
    void run();
  }

  return {
    status: syncConfigured ? 'signedOut' : 'off',
    email: null,
    lastSyncAt: null,
    error: null,
    configured: syncConfigured,

    async start() {
      if (!supabase) return;
      const { data } = await supabase.auth.getSession();
      supabase.auth.onAuthStateChange((_event, session) => {
        if ((session?.user.id ?? null) !== profileId) {
          setTimeout(() => void restart().catch(err => set({ status: 'error', error: friendly(err) })), 0);
        }
      });
      void refreshPush().catch(() => {}); // tried again on the next start
      if (data.session) await bind(data.session.user.id, data.session.user.email ?? null);

      // Sync soon after local edits, when the tab regains focus, when the network returns, and periodically.
      useData.subscribe((s, prev) => {
        if (s.events !== prev.events || s.tasks !== prev.tasks || s.calendars !== prev.calendars || s.settings !== prev.settings) schedule(3000);
      });
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('online', () => schedule(500));
        window.addEventListener('focus', () => schedule(1000));
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'hidden') schedule(0);
        });
      }
      setInterval(() => schedule(0), 60_000);
    },

    async sendCode(email) {
      const { error } = await supabase!.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
      if (error) throw new Error(error.message);
    },

    async verifyCode(email, code) {
      const { data, error } = await supabase!.auth.verifyOtp({ email, token: code, type: 'email' });
      if (error || !data.user) throw new Error(error?.message ?? 'verify-failed');
      await bind(data.user.id, data.user.email ?? email);
    },

    async signInWithGoogle() {
      if (Platform.OS === 'web') {
        const { error } = await supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
        if (error) throw new Error(error.message);
        return; // the page navigates to Google; start() picks the session up on return
      }
      const redirectTo = Linking.createURL('auth-callback');
      const { data, error } = await supabase!.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error || !data.url) throw new Error(error?.message ?? 'google-failed');
      const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (res.type !== 'success') return; // cancelled
      const code = new URL(res.url).searchParams.get('code');
      if (!code) throw new Error(new URL(res.url).searchParams.get('error_description') ?? 'google-failed');
      const ex = await supabase!.auth.exchangeCodeForSession(code);
      if (ex.error || !ex.data.user) throw new Error(ex.error?.message ?? 'google-failed');
      await bind(ex.data.user.id, ex.data.user.email ?? null);
    },

    async signOut() {
      await flushWrites();
      await disablePush().catch(() => {});
      const result = await supabase?.auth.signOut({ scope: 'local' });
      if (result?.error) throw result.error;
      await restart();
      set({ status: 'signedOut', email: null });
    },

    async syncNow() {
      await run();
    },
  };
});

export interface VersionRow {
  rev: number;
  savedAt: string;
  data: Rec;
}

/** Saved versions of one record from the server (newest first). Needs a signed-in session. */
export async function fetchVersions(kind: Kind, id: string): Promise<VersionRow[]> {
  if (!supabase || useSync.getState().status === 'signedOut' || useSync.getState().status === 'off') return [];
  const { data, error } = await supabase
    .from('record_versions')
    .select('rev,saved_at,data')
    .eq('user_id', profileId)
    .eq('kind', kind)
    .eq('id', id)
    .order('rev', { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  if (switching || (await supabase.auth.getSession()).data.session?.user.id !== profileId) return [];
  return (data ?? []).map((r) => ({ rev: r.rev as number, savedAt: r.saved_at as string, data: r.data as Rec }));
}
