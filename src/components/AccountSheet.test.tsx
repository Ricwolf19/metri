import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { setSyncState } from '@/features/sync/status';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { AccountSheet } from './AccountSheet';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));
let mockLocal = false;
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ tier: mockLocal ? 'local' : 'free', isLocalOnly: mockLocal }),
}));
// The panel is a sheet of its own (tested there): here only when it opens.
const mockPanel = jest.fn();
jest.mock('@/features/sync/SyncPanel', () => ({
  SyncPanel: ({ visible }: { visible: boolean }) => {
    mockPanel(visible);
    return null;
  },
}));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The gesture handler's native module is not registered under Jest (Sheet.test.tsx).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, right: 0, bottom: 34, left: 0 },
};

/** The sheet as the menu holds it: open until a row closes it. */
const Harness = () => {
  const [visible, setVisible] = useState(true);
  return <AccountSheet visible={visible} onClose={() => setVisible(false)} />;
};

const open = () =>
  renderWithProviders(
    <SafeAreaProvider initialMetrics={METRICS}>
      <Harness />
    </SafeAreaProvider>,
  );

describe('AccountSheet', () => {
  beforeEach(() => {
    settings.setLocale('en');
    setSyncState('off');
    mockLocal = false;
    jest.clearAllMocks();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  // Owner's call, 2026-12-03: sync, the plan and the beta program were three
  // rows of the menu; they are one entry's sheet now, each still saying where it stands.
  it('holds sync, the plan and the beta program, each with where it stands', async () => {
    await open();
    expect(screen.getByRole('header', { name: 'Account & sync' })).toBeTruthy();
    await act(() => setSyncState('paused'));
    expect(screen.getByRole('button', { name: /Sync.*Paused for maintenance/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Plan.*Free account/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Beta program/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Create a free account/ })).toBeNull();
  });

  it('offers a lifter with no account the way to make one', async () => {
    mockLocal = true;
    await open();
    expect(screen.getByRole('button', { name: /Plan.*Local/ })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /Create a free account/ }));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/sign-up');
  });

  it.each([
    [/Plan/, '/plan'],
    [/Beta program/, '/beta'],
  ])('opens %s', async (name, href) => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name }));
    expect(mockPush).toHaveBeenCalledWith(href);
  });

  // On iOS a Modal presented while another is still up may never show: the
  // panel waits for this sheet's fall to end and its Modal to be gone.
  it('opens the sync panel once the sheet is gone', async () => {
    jest.useFakeTimers();
    await open();
    await fireEvent.press(screen.getByRole('button', { name: /Sync/ }));
    expect(mockPanel).toHaveBeenLastCalledWith(false);
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(mockPanel).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('header', { name: 'Account & sync' })).toBeNull();
  });
});
