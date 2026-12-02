import { beforeEach, describe, expect, it, vi } from 'vitest';

const updates = vi.hoisted(() => ({
  isEnabled: true,
  runtimeVersion: 'rt-1',
  checkForUpdateAsync: vi.fn(),
  fetchUpdateAsync: vi.fn(),
  reloadAsync: vi.fn(),
}));

vi.mock('expo-updates', () => updates);
vi.mock('@/lib/telemetry', () => ({ captureError: vi.fn() }));
vi.mock('@/lib/env', () => ({ APP_VERSION: '1.0.0' }));

const load = async () => {
  vi.resetModules();
  return import('./ota');
};

describe('stageOtaUpdate', () => {
  beforeEach(() => {
    updates.checkForUpdateAsync.mockReset();
    updates.fetchUpdateAsync.mockReset();
  });

  it('asks again after the channel had nothing yet (the API can announce first)', async () => {
    const { stageOtaUpdate } = await load();
    updates.checkForUpdateAsync.mockResolvedValueOnce({ isAvailable: false });
    expect(await stageOtaUpdate()).toBe(false);

    updates.checkForUpdateAsync.mockResolvedValueOnce({ isAvailable: true });
    updates.fetchUpdateAsync.mockResolvedValueOnce({ isNew: true });
    expect(await stageOtaUpdate()).toBe(true);
    expect(updates.checkForUpdateAsync).toHaveBeenCalledTimes(2);
  });

  it('asks again after a failed download', async () => {
    const { stageOtaUpdate } = await load();
    updates.checkForUpdateAsync.mockRejectedValueOnce(new Error('boom'));
    expect(await stageOtaUpdate()).toBe(false);

    updates.checkForUpdateAsync.mockResolvedValueOnce({ isAvailable: true });
    updates.fetchUpdateAsync.mockResolvedValueOnce({ isNew: true });
    expect(await stageOtaUpdate()).toBe(true);
  });

  it('shares one staged download across callers', async () => {
    const { stageOtaUpdate } = await load();
    updates.checkForUpdateAsync.mockResolvedValue({ isAvailable: true });
    updates.fetchUpdateAsync.mockResolvedValue({ isNew: true });
    const [a, b] = await Promise.all([stageOtaUpdate(), stageOtaUpdate()]);
    expect(await stageOtaUpdate()).toBe(true);
    expect([a, b]).toEqual([true, true]);
    expect(updates.fetchUpdateAsync).toHaveBeenCalledTimes(1);
  });
});

describe('pendingUpdateIdOf', () => {
  const createdAt = new Date('2026-12-02T10:00:00Z');

  it('names the downloaded update a restart would apply', async () => {
    const { pendingUpdateIdOf } = await load();
    expect(
      pendingUpdateIdOf(true, {
        isUpdatePending: true,
        downloadedUpdate: { updateId: 'u-2', createdAt },
      }),
    ).toBe('u-2');
  });

  it('names nothing until the download has finished', async () => {
    const { pendingUpdateIdOf } = await load();
    expect(pendingUpdateIdOf(true, { isUpdatePending: false })).toBeNull();
    expect(
      pendingUpdateIdOf(true, {
        isUpdatePending: false,
        downloadedUpdate: { updateId: 'u-2', createdAt },
      }),
    ).toBeNull();
  });

  it('names nothing on a build without expo-updates (a dev build)', async () => {
    const { pendingUpdateIdOf } = await load();
    expect(
      pendingUpdateIdOf(false, {
        isUpdatePending: true,
        downloadedUpdate: { updateId: 'u-2', createdAt },
      }),
    ).toBeNull();
  });

  it('keys a rollback, which has no id, by its time', async () => {
    const { pendingUpdateIdOf } = await load();
    expect(
      pendingUpdateIdOf(true, { isUpdatePending: true, downloadedUpdate: { createdAt } }),
    ).toBe(`rollback:${createdAt.getTime()}`);
  });
});
