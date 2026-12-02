import { beforeEach, describe, expect, it, vi } from 'vitest';

import { foodLogs, users } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));
vi.mock('@/lib/telemetry', () => ({ captureError: vi.fn() }));
// `@/lib/env` (what's new, through the store) reads `expo-constants`, which needs React Native.
vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));
// MMKV, in memory: the inbox's cache and marks as the device keeps them.
vi.mock('@/lib/storage', () => {
  const values = new Map<string, string>();
  return {
    SettingKeys: {
      inboxMessages: 'inbox.messages',
      inboxRead: 'inbox.read',
      inboxDismissed: 'inbox.dismissed',
      inboxNewsSeen: 'inbox.newsSeen',
    },
    storage: {
      getString: (key: string) => values.get(key),
      set: (key: string, value: string) => void values.set(key, value),
      contains: (key: string) => values.has(key),
      clearAll: () => values.clear(),
    },
  };
});

const { db } = await import('@/db/client');
const { storage } = (await import('@/lib/storage')) as unknown as {
  storage: { clearAll: () => void };
};
const { refreshInbox, refreshStartTasks } = await import('./refresh');
const { readInboxCache, saveInbox } = await import('./store');

const U = 'u1';
const TODAY = '2026-12-02';

const done = () =>
  (readInboxCache()?.tasks ?? []).filter((task) => task.done).map((task) => task.step);

const logFood = (id: string) =>
  db
    .insert(foodLogs)
    .values({
      id,
      userId: U,
      date: TODAY,
      meal: 'lunch',
      name: 'Rice',
      kcal: 500,
      proteinG: 10,
      carbsG: 100,
      fatG: 2,
    })
    .run();

describe('the first steps on the device', () => {
  beforeEach(() => {
    db.delete(foodLogs).run();
    db.delete(users).run();
    // The store keeps one snapshot per process: each test starts with a forced refresh or a save.
    storage.clearAll();
    db.insert(users).values({ id: U, email: null, authKind: 'local' }).run();
  });

  it('are worked out with the notes, all seven open on a fresh install', () => {
    refreshInbox(U, { today: TODAY, force: true });
    expect(readInboxCache()?.tasks).toHaveLength(7);
    expect(done()).toEqual([]);
  });

  // A first food logged leaves the bell at once, not at tomorrow's refresh.
  it('check a step off as soon as it is done, the notes kept as they were', () => {
    refreshInbox(U, { today: TODAY, force: true });
    const notes = readInboxCache()?.messages;
    logFood('f1');
    refreshStartTasks(U);
    expect(done()).toEqual(['food']);
    expect(readInboxCache()?.messages).toEqual(notes);
    expect(readInboxCache()?.day).toBe(TODAY);
  });

  it("never write into another lifter's cache", () => {
    saveInbox('someone-else', TODAY, []);
    logFood('f1');
    refreshStartTasks(U);
    expect(readInboxCache()?.userId).toBe('someone-else');
    expect(readInboxCache()?.tasks).toEqual([]);
  });
});
