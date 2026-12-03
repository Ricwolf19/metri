import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { setSyncState } from '@/features/sync/status';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { HeaderMenu } from './HeaderMenu';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));
let mockLocal = false;
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ tier: 'free', isLocalOnly: mockLocal, signOut: jest.fn() }),
}));
// The sheet is its own (AccountSheet.test.tsx): here only whether the menu opens it.
const mockAccount = jest.fn();
jest.mock('./AccountSheet', () => ({
  ...jest.requireActual<object>('./AccountSheet'),
  AccountSheet: ({ visible }: { visible: boolean }) => {
    mockAccount(visible);
    return null;
  },
}));
const mockOpenSpotlight = jest.fn();
jest.mock('@/features/spotlight/context', () => ({
  useSpotlight: () => ({ open: mockOpenSpotlight }),
}));
// Kept mounted while hidden, as iOS keeps a Modal until it reports `onDismiss`,
// so a test can play that moment (the preset's mock unmounts it at once).
jest.mock('react-native/Libraries/Modal/Modal', () => {
  const { View: MockView } = jest.requireActual<typeof import('react-native')>('react-native');
  const MockModal = ({ visible, children, ...props }: { visible: boolean; children?: unknown }) => (
    <MockView {...props}>{visible ? (children as React.ReactNode) : null}</MockView>
  );
  return { __esModule: true, default: MockModal };
});
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);

// The preset's View shares one `measureInWindow` mock that never answers; the
// menu opens only once it knows where the gear is, so here it reports a frame.
type Measure = (cb: (x: number, y: number, w: number, h: number) => void) => void;
const { default: mockNativeMethods } = jest.requireActual<{
  default: { measureInWindow: jest.Mock<Measure> };
}>('@react-native/jest-preset/jest/MockNativeMethods');

/** The dropdown's Modal, as the menu last rendered it. */
const dropdown = () => {
  const [modal] = screen.container.queryAll(
    (n) => typeof n.type === 'string' && 'statusBarTranslucent' in n.props,
  );
  return modal;
};

const open = async () => {
  mockNativeMethods.measureInWindow.mockImplementation((cb) => cb(311, 40, 31.5, 31.5));
  await renderWithProviders(<HeaderMenu />);
  await fireEvent.press(screen.getByRole('button', { name: 'More options' }));
};

describe('HeaderMenu', () => {
  beforeEach(() => {
    settings.setLocale('en');
    setSyncState('off');
    mockLocal = false;
    jest.clearAllMocks();
  });

  // The backdrop wraps the dropdown. Left accessible (Pressable's default) it
  // merged every entry into one element, which VoiceOver could not get inside.
  it('leaves every entry reachable by a screen reader', async () => {
    await open();
    const entry = screen.getByRole('menuitem', { name: /Settings/ });
    // No element above an entry may be an accessibility element of its own.
    for (let node = entry.parent; node; node = node.parent) {
      expect(node.props.accessible).not.toBe(true);
    }
    await fireEvent.press(screen.getByRole('menuitem', { name: /Notifications/ }));
    expect(mockPush).toHaveBeenCalledWith('/notifications');
  });

  // The dropdown is placed from the gear's frame in the window: the Modal must
  // share that space on every Android, status bar included.
  it('opens edge to edge, in the space the gear was measured in', async () => {
    await open();
    const modal = dropdown();
    expect(modal?.props.statusBarTranslucent).toBe(true);
    expect(modal?.props.navigationBarTranslucent).toBe(true);
  });

  // Owner's call, 2026-12-03: Search left the menu, and sync, the plan, the beta
  // program and "Create a free account" became one entry with a sheet of its own.
  it('lists settings, account & sync, notifications, the terms and signing out', async () => {
    await open();
    const items = screen.getAllByRole('menuitem');
    const expected = [/Settings/, /Account & sync/, /Notifications/, /Terms & Privacy/, /Sign out/];
    expect(items).toHaveLength(expected.length);
    expected.forEach((name, i) => expect(items[i]).toBe(screen.getByRole('menuitem', { name })));
    for (const gone of [/Search/, /Beta program/, /^Plan/, /^Sync/, /Create a free account/]) {
      expect(screen.queryByRole('menuitem', { name: gone })).toBeNull();
    }
  });

  it('keeps no account row for a lifter with no account: it lives in the sheet', async () => {
    mockLocal = true;
    await open();
    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
    expect(screen.queryByRole('menuitem', { name: /Sign out|Create a free account/ })).toBeNull();
  });

  // The menu's entry is the sync state's only text equivalent (the tab bar's line
  // is the glance): it says where sync stands in words, and opens the sheet.
  it('says where sync stands in words, and opens its sheet once the dropdown is gone', async () => {
    await open();
    await act(() => setSyncState('paused'));
    const entry = screen.getByRole('menuitem', { name: /Account & sync.*Paused for maintenance/ });
    expect(mockAccount).toHaveBeenLastCalledWith(false);
    await fireEvent.press(entry);
    // Jest runs as iOS, which presents one modal at a time: the sheet waits for
    // the dropdown's Modal to report it is gone.
    expect(mockAccount).toHaveBeenLastCalledWith(false);
    await act(() => dropdown()?.props.onDismiss());
    expect(mockAccount).toHaveBeenLastCalledWith(true);
  });

  it('says sync is off for a lifter it does not run for', async () => {
    await open();
    expect(screen.getByRole('menuitem', { name: /Account & sync.*Off/ })).toBeTruthy();
  });

  // The spotlight's way in for a screen reader, which cannot pull at the top of
  // a tab: a Search action on the gear, now that the menu has no Search entry.
  it('carries Search as an action of the gear', async () => {
    await renderWithProviders(<HeaderMenu />);
    const gear = screen.getByRole('button', { name: 'More options' });
    expect(gear.props.accessibilityActions).toEqual([{ name: 'search', label: 'Search' }]);
    await fireEvent(gear, 'accessibilityAction', { nativeEvent: { actionName: 'search' } });
    expect(mockOpenSpotlight).toHaveBeenCalledTimes(1);
  });
});
