import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { SyncPausedError } from './errors';
import { getSyncState, setSyncState } from './status';
import { useAutoSync } from './useAutoSync';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockSwitch = { paused: true };
const mockSyncNow = jest.fn<(userId: string) => Promise<{ pushed: number; pulled: number }>>();
const mockCaptureError = jest.fn();
type MockNetListener = (state: { isConnected: boolean }) => void;
const mockAddNetworkListener = jest.fn((_listener: MockNetListener) => ({ remove: jest.fn() }));

jest.mock('./paused', () => ({
  get SYNC_PAUSED() {
    return mockSwitch.paused;
  },
}));
jest.mock('./engine', () => ({
  syncNow: (userId: string) => mockSyncNow(userId),
  hasLocalChanges: () => false,
}));
jest.mock('./log', () => ({ logSync: jest.fn() }));
jest.mock('@/lib/telemetry', () => ({ captureError: (e: unknown) => mockCaptureError(e) }));
jest.mock('expo-network', () => ({
  addNetworkStateListener: (listener: MockNetListener) => mockAddNetworkListener(listener),
}));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1' }, can: () => true }),
}));

// Kept for the whole file: React Native's jest setup already makes this a mock, and
// restoring a spy on a mock would strip the subscription it returns.
const appListener = jest.spyOn(AppState, 'addEventListener');

describe('useAutoSync', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSwitch.paused = true;
    setSyncState('off');
  });

  // Owner's call, 2026-12-01: sync is paused for maintenance. Premium reads it
  // as paused, never an error, and no cycle starts — not on mount, a foreground or a reconnect.
  it('starts no cycle while sync is paused and reads as paused', async () => {
    await renderHook(() => useAutoSync());
    expect(getSyncState()).toBe('paused');
    expect(mockSyncNow).not.toHaveBeenCalled();
    expect(appListener).not.toHaveBeenCalled();
    expect(mockAddNetworkListener).not.toHaveBeenCalled();
  });

  // The switch back on while metrifitness.com still pauses: its answer stops the loop
  // quietly — no red line, no Sentry report, no retry on every foreground.
  it('takes the server’s pause as an answer, never an error to report', async () => {
    mockSwitch.paused = false;
    mockSyncNow.mockRejectedValue(new SyncPausedError());
    await renderHook(() => useAutoSync());
    await waitFor(() => expect(getSyncState()).toBe('paused'));
    expect(mockSyncNow).toHaveBeenCalledTimes(1);
    expect(mockCaptureError).not.toHaveBeenCalled();
  });

  // The loop stops on a pause, so a reconnect runs nothing: an "offline" drawn on
  // the way down stayed dashed until the next launch.
  it('stays paused through a network drop and back', async () => {
    mockSwitch.paused = false;
    mockSyncNow.mockRejectedValue(new SyncPausedError());
    await renderHook(() => useAutoSync());
    await waitFor(() => expect(getSyncState()).toBe('paused'));
    const onNetwork = mockAddNetworkListener.mock.calls[0][0];

    await act(async () => onNetwork({ isConnected: false }));
    expect(getSyncState()).toBe('paused');
    await act(async () => onNetwork({ isConnected: true }));
    expect(getSyncState()).toBe('paused');
    expect(mockSyncNow).toHaveBeenCalledTimes(1);
  });

  it('runs a cycle once the switch is off and the server answers', async () => {
    mockSwitch.paused = false;
    mockSyncNow.mockResolvedValue({ pushed: 0, pulled: 0 });
    await renderHook(() => useAutoSync());
    await waitFor(() => expect(getSyncState()).toBe('synced'));
    expect(mockSyncNow).toHaveBeenCalledWith('u1');
  });
});
