import { useSync } from './service';
import { supabase } from './supabase';

/**
 * Delete the signed-in user's account on the server (function `delete_my_account`, migration 0002;
 * synced records and version history go with it), then sign out on this device.
 * Throws on failure and signs out only after the server confirmed, so a failed deletion never looks done.
 */
export async function deleteAccount(): Promise<void> {
  if (!supabase) throw new Error('not-configured');
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw new Error(error.message);
  await useSync.getState().signOut();
}
