import { beforeEach, describe, expect, it, vi } from 'vitest';

const disk = new Map<string, unknown>();
vi.mock('./storage', () => ({
  recordStorage: {
    loadAll: async () => Object.fromEntries(disk),
    putMany: async (list: [string, unknown][]) => list.forEach(([k, v]) => disk.set(k, structuredClone(v))),
    removeMany: async (keys: string[]) => keys.forEach((k) => disk.delete(k)),
    requestPersistence: async () => true,
  },
}));

const { useData, flushWrites } = await import('./store');

beforeEach(() => {
  disk.clear();
  useData.setState({ loaded: false, calendars: {}, events: {}, tasks: {}, undoStack: [] });
});

describe('duplicate auto-created calendars', () => {
  it('a sync pull that brings another "Lịch của tôi" is merged into one, events follow, and it persists', async () => {
    await useData.getState().init();
    const local = Object.values(useData.getState().calendars)[0];
    const eventId = useData.getState().createEvent({
      calendarId: local.id, title: 'Tạo trước khi đồng bộ', description: '', location: '', color: null,
      allDay: true, start: '2026-12-12', end: '2026-12-13', timeZone: null,
    });
    const remote = { ...local, id: 'remote-cal', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', isDefault: true };
    useData.getState().applyRemote({ calendars: [remote] });
    await flushWrites();

    const state = useData.getState();
    const alive = Object.values(state.calendars).filter((c) => !c.deletedAt);
    expect(alive.map((c) => c.id)).toEqual(['remote-cal']); // older one is kept
    expect(alive[0].isDefault).toBe(true);
    expect(state.events[eventId!].calendarId).toBe('remote-cal');
    expect((disk.get(`cal:${local.id}`) as { deletedAt: string | null }).deletedAt).not.toBeNull();
  });
});
