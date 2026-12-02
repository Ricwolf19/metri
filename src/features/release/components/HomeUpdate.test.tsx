import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { DialogProvider, ToastProvider } from '@/components/ui';
import { settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import type { LatestRelease } from '../payload';
import type { AppUpdate } from '../useAppUpdate';
import { HomeUpdate } from './HomeUpdate';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockRelease: LatestRelease = {
  version: '1.31.0',
  tag: 'metri-v1.31.0',
  runtimeVersion: 'rt-1',
  apkUrl: 'https://github.com/x/metri/releases/download/metri-v1.31.0/metri-1.31.0.apk',
  sha256: 'abc',
  sizeBytes: 50_000_000,
  notes: 'Fixes.',
  publishedAt: '2026-12-02T10:00:00Z',
  releaseUrl: 'https://github.com/x/metri/releases/tag/metri-v1.31.0',
};
let mockUpdate: AppUpdate | null = null;
// The release check is its own (`useAppUpdate`): an account's answer is what the test sets.
jest.mock('../useAppUpdate', () => ({ useAppUpdate: () => mockUpdate }));
let mockPending = false;
jest.mock('expo-updates', () => ({
  isEnabled: true,
  runtimeVersion: 'rt-1',
  useUpdates: () =>
    mockPending
      ? {
          isUpdatePending: true,
          downloadedUpdate: { updateId: 'u-2', createdAt: new Date('2026-12-02T10:00:00Z') },
        }
      : { isUpdatePending: false },
  reloadAsync: async () => {},
}));
jest.mock('@/lib/telemetry', () => ({ captureError: () => {} }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// Home is the screen in focus: its focus effect runs as a plain effect.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});
jest.mock('@/db/client', () => {
  const chain: object = new Proxy(() => chain, {
    get: (_target, key) => (key === 'then' ? undefined : chain),
    apply: () => chain,
  });
  return { db: chain, sqlite: {} };
});
// No workout open.
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [], updatedAt: 1 }) }));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1' }, hasServerAccount: true, isPremium: true }),
}));
jest.mock('@/lib/open-external', () => ({ openExternal: () => {} }));

const renderHome = () =>
  renderWithProviders(
    <ToastProvider>
      <DialogProvider>
        <HomeUpdate userId="u1" />
      </DialogProvider>
    </ToastProvider>,
  );

// Owner's call, 2026-12-02: the popup offers an update once; the card stays as the reminder.
describe('HomeUpdate', () => {
  beforeEach(() => {
    storage.clearAll();
    settings.setLocale('en');
    mockUpdate = null;
    mockPending = false;
  });

  it('keeps the restart card after a Later on the popup', async () => {
    mockUpdate = { release: mockRelease, kind: 'ota' };
    mockPending = true;
    await renderHome();
    expect(screen.getByRole('header', { name: 'Update ready' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Later' }));
    expect(screen.queryByRole('header', { name: 'Update ready' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Restart to update' })).toBeTruthy();
  });

  it('keeps the download card after a Later on the popup', async () => {
    mockUpdate = { release: mockRelease, kind: 'apk' };
    await renderHome();
    expect(screen.getByRole('header', { name: 'metri 1.31.0 is ready' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Later' }));
    expect(screen.queryByRole('header', { name: 'metri 1.31.0 is ready' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Download update' })).toBeTruthy();
  });

  // Local users never run the release check, so no APK popup reaches them.
  it('offers no download without the release check', async () => {
    await renderHome();
    expect(screen.queryByRole('header', { name: /is ready$/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Download update' })).toBeNull();
  });
});
