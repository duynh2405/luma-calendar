import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { refreshFeed } from './icsfeeds';

const mocks = vi.hoisted(() => ({
  profileId: null as string | null,
  invoke: vi.fn(),
  getSession: vi.fn(),
}));
vi.mock('./profile', () => mocks);
vi.mock('./store', () => ({ useData: {} }));
vi.mock('@/sync/supabase', () => ({ supabase: {
  auth: { getSession: mocks.getSession }, functions: { invoke: mocks.invoke },
} }));
vi.mock('@/features/settings/ics-import', () => ({ importIcsText: () => ({ parsed: { events: 2 } }) }));

const feed = { id: 'sample', name: 'Test', url: 'https://example.invalid/calendar.ics' };
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('blocked')));
  mocks.getSession.mockResolvedValue({ data: { session: { user: { id: 'A' }, access_token: 'test' } } });
});
afterEach(() => vi.unstubAllGlobals());

it.each([null, 'B'])('does not forward the feed URL for profile %s using session A', async id => {
  mocks.profileId = id;
  expect((await refreshFeed(feed)).lastError).toBe('fetch-blocked');
  expect(mocks.invoke).not.toHaveBeenCalled();
});

it('can fall back to the matching session after a failed direct request', async () => {
  mocks.profileId = 'A';
  mocks.invoke.mockResolvedValue({ data: { text: 'BEGIN:VCALENDAR' } });
  expect((await refreshFeed(feed)).count).toBe(2);
  expect(mocks.invoke).toHaveBeenCalledWith('ics-proxy', {
    headers: { Authorization: 'Bearer test' }, body: { url: feed.url },
  });
});
