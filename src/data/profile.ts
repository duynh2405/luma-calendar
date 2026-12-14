import { recordStorage as disk } from './storage';
import type { RecordStorage } from './storage-types';

// One immutable namespace per runtime. A session change requires a fresh app tree.
export function scopedStorage(storage: RecordStorage, prefix: string): RecordStorage {
  return {
    async loadAll() {
      const entries = Object.entries(await storage.loadAll());
      return Object.fromEntries(entries.filter(([key]) => prefix ? key.startsWith(prefix) : !key.startsWith('profile/'))
        .map(([key, value]) => [key.slice(prefix.length), value]));
    },
    putMany: (entries) => storage.putMany(entries.map(([k, v]) => [prefix + k, v])),
    removeMany: (keys) => storage.removeMany(keys.map(k => prefix + k)),
    requestPersistence: () => storage.requestPersistence(),
  };
}

export let recordStorage = scopedStorage(disk, '');
export let profileId: string | null = null;
export async function openProfile(id: string | null) {
  const legacy = (await disk.loadAll())['sync:meta'] as { userId?: string } | undefined;
  const prefix = (legacy?.userId ?? null) === id ? '' : 'profile/' + (id ?? 'guest') + '/';
  recordStorage = scopedStorage(disk, prefix);
  profileId = id;
}
