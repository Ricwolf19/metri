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
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ tier: 'free', isLocalOnly: false, signOut: jest.fn() }),
}));
// The panel is a sheet of its own (tested there): here only whether the menu opens it.
const mockPanel = jest.fn();
jest.mock('@/features/sync/SyncPanel', () => ({
  SyncPanel: ({ visible }: { visible: boolean }) => {
    mockPanel(visible);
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

  // Owner's call, 2026-12-02: the beta flask left the header row for the menu.
  it('opens the beta program from the menu', async () => {
    await open();
    await fireEvent.press(screen.getByRole('menuitem', { name: /Beta program/ }));
    expect(mockPush).toHaveBeenCalledWith('/beta');
  });

  // The sync avatar is gone: the menu's Sync row says the state in words (the
  // tab bar's line is only the glance) and opens the panel the avatar did.
  it('says where sync stands in words, and opens its panel', async () => {
    await open();
    await act(() => setSyncState('paused'));
    expect(screen.getByRole('menuitem', { name: /Sync.*Paused for maintenance/ })).toBeTruthy();
    expect(mockPanel).toHaveBeenLastCalledWith(false);
    await fireEvent.press(screen.getByRole('menuitem', { name: /Sync/ }));
    // Jest runs as iOS, which presents one modal at a time: the panel waits for
    // the dropdown's Modal to report it is gone.
    expect(mockPanel).toHaveBeenLastCalledWith(false);
    await act(() => dropdown()?.props.onDismiss());
    expect(mockPanel).toHaveBeenLastCalledWith(true);
  });

  it('says sync is off for a lifter it does not run for', async () => {
    await open();
    expect(screen.getByRole('menuitem', { name: /Sync.*Off/ })).toBeTruthy();
  });

  // The spotlight's other way in: a screen reader cannot pull at the top of a
  // tab, and a short tab never lets one start on Android.
  it('opens the search first in the menu, once the dropdown is gone', async () => {
    await open();
    const first = screen.getAllByRole('menuitem')[0];
    expect(first).toBe(screen.getByRole('menuitem', { name: /Search/ }));
    await fireEvent.press(first);
    expect(mockOpenSpotlight).not.toHaveBeenCalled();
    await act(() => dropdown()?.props.onDismiss());
    expect(mockOpenSpotlight).toHaveBeenCalledTimes(1);
    // A later dismissal on its own opens nothing more.
    await act(() => dropdown()?.props.onDismiss());
    expect(mockOpenSpotlight).toHaveBeenCalledTimes(1);
  });
});
