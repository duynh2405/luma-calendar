/**
 * Uploads the planned reminders of the signed-in account, so the server can send them to browsers that are closed.
 * Runs on every platform: a change made on one device updates what the iPhone is reminded of.
 * Waits for the first finished sync, so a device that was away does not upload an outdated plan.
 */
import { profileId } from '@/data/profile';
import { supabase } from '@/sync/supabase';

export interface QueuedReminder {
  id: string;
  fireAt: string;
  title: string;
  body: string;
}

let plan: QueuedReminder[] | null = null;
let synced = false;
let uploaded = '';
let current: Promise<void> | undefined;

async function upload() {
  while (supabase && synced && plan) {
    const items = plan;
    const key = JSON.stringify(items);
    if (key === uploaded) return;
    const session = (await supabase.auth.getSession()).data.session;
    if (!session || session.user.id !== profileId) return;
    const { error } = await supabase.rpc('replace_push_queue', { items });
    if (error) throw new Error(error.message);
    uploaded = key;
  }
}

/** Throws when the upload fails; background callers use the two functions below, which retry on the next plan. */
export async function uploadQueue(force = false): Promise<void> {
  if (force) {
    await current?.catch(() => {});
    uploaded = '';
  }
  current ??= upload().finally(() => {
    current = undefined;
  });
  return current;
}

const inBackground = () => void uploadQueue().catch(() => {});

export function setQueuePlan(items: QueuedReminder[]) {
  plan = items;
  inBackground();
}

export function queueSynced() {
  synced = true;
  inBackground();
}
