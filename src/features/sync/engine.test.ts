import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SyncPausedError, classifySyncFailure } from './errors';

// The kill switch is a module constant; tests drive both positions through a getter.
const mock = vi.hoisted(() => ({
  paused: true,
  cookie: 'better-auth.session=abc',
  cursor: null as string | null,
  tombstones: [] as Record<string, unknown>[],
}));

vi.mock('./paused', () => ({
  get SYNC_PAUSED() {
    return mock.paused;
  },
}));
vi.mock('@/lib/env', () => ({ API_URL: 'https://api.test' }));
vi.mock('@/features/auth/auth-client', () => ({
  authClient: { getCookie: vi.fn(() => mock.cookie) },
}));
vi.mock('./state', () => ({
  getDeviceId: () => 'device-1',
  getCursor: () => mock.cursor,
  setCursor: vi.fn((_userId: string, cursor: string | null) => {
    mock.cursor = cursor;
  }),
  getPushWatermark: () => 0,
  setPushWatermark: vi.fn(),
}));
// Nothing the user owns: only the queued tombstones answer, so a cycle pushes them alone.
vi.mock('@/db/client', () => ({
  sqlite: {
    getAllSync: vi.fn((sql: string) =>
      sql.includes('from sync_deletions') ? mock.tombstones : [],
    ),
    getFirstSync: vi.fn(() => null),
    runSync: vi.fn(),
    withTransactionSync: vi.fn((fn: () => void) => fn()),
  },
}));

const { authClient } = await import('@/features/auth/auth-client');
const { sqlite } = await import('@/db/client');
const { syncNow } = await import('./engine');

const fetchMock = vi.fn<typeof fetch>();
vi.stubGlobal('fetch', fetchMock);

const answer = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

const urls = () => fetchMock.mock.calls.map(([url]) => String(url));

beforeEach(() => {
  vi.clearAllMocks();
  mock.paused = true;
  mock.cursor = null;
  mock.tombstones = [];
});

describe('syncNow while sync is paused for maintenance', () => {
  // Owner's call, 2026-12-01: no push or pull may run, whoever asks for a cycle.
  it('refuses before reading the session and sends nothing', async () => {
    mock.tombstones = [{ id: 't1', table_name: 'set_logs', row_id: 's1', deleted_at: 1 }];
    await expect(syncNow('u1')).rejects.toBeInstanceOf(SyncPausedError);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(authClient.getCookie).not.toHaveBeenCalled();
    // The queue is left as it was, for the day sync returns.
    expect(sqlite.runSync).not.toHaveBeenCalled();
  });
});

describe('syncNow with the switch off (the engine itself)', () => {
  beforeEach(() => {
    mock.paused = false;
  });

  it('pushes what is queued, then pulls until the server is done', async () => {
    mock.tombstones = [{ id: 't1', table_name: 'set_logs', row_id: 's1', deleted_at: 1 }];
    fetchMock
      .mockResolvedValueOnce(answer(200, { ok: true, count: 1 }))
      .mockResolvedValueOnce(answer(200, { rows: [], cursor: 'c1', hasMore: false }));

    await expect(syncNow('u1')).resolves.toEqual({ pushed: 1, pulled: 0 });
    expect(urls()).toEqual(['https://api.test/api/sync/push', 'https://api.test/api/sync/pull']);
    const pushed = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(pushed.deletions).toEqual([{ table: 'set_logs', id: 's1', deletedAt: 1 }]);
    expect(mock.cursor).toBe('c1');
  });

  // An older paused server, or the switch flipped back before metrifitness.com resumes:
  // its 503 is a pause, never a failure to report nor a session to drop.
  it('reads the server’s maintenance answer as a pause', async () => {
    fetchMock.mockResolvedValueOnce(answer(503, { error: 'sync_paused' }));
    const failure = await syncNow('u1').catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(SyncPausedError);
    expect(classifySyncFailure(failure)).toBe('paused');
    expect(urls()).toEqual(['https://api.test/api/sync/pull']);
  });

  it('keeps any other 503 an ordinary failure', async () => {
    fetchMock.mockResolvedValueOnce(answer(503, { error: 'sync_failed' }));
    const failure = await syncNow('u1').catch((e: unknown) => e);
    expect(classifySyncFailure(failure)).toBe('error');
  });
});
