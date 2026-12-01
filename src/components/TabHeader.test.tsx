import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { TabHeader } from './TabHeader';

// Jest hoists `jest.mock` above the imports: only `mock`-prefixed names may be
// captured by a factory, and only read lazily (inside the returned functions).
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({
    user: { avatarUri: null },
    tier: 'free',
    isLocalOnly: false,
    signOut: jest.fn(),
  }),
}));
// The panel is a sheet of its own; here only the button that opens it matters.
jest.mock('@/features/sync/SyncPanel', () => ({ SyncPanel: () => null }));
// The photo-less avatar is an SVG, which Jest has no transformer for.
jest.mock('./ui/Avatar', () => ({ Avatar: () => null }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The sync ring asks for the system's reduce-motion setting, which the shipped mock lacks.
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated/mock'),
  useReducedMotion: () => false,
}));

describe('TabHeader', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // A tab has no top bar: its title row carries what the floating pill held.
  it('puts the tab’s title beside the avatar, the beta flask, the guides and the menu', async () => {
    await renderWithProviders(<TabHeader title="Nutrition" subtitle="What you ate today." />);
    expect(screen.getByRole('header').props.children).toBe('Nutrition');
    expect(screen.getByText('What you ate today.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sync status' })).toBeTruthy();
    for (const name of ['Beta program', 'Guides & tools', 'More options']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    // The menu comes last: its dropdown hangs from the row's trailing edge.
    const names = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    expect(names.at(-1)).toBe('More options');
  });

  // Four controls leave a 360 dp phone about 150 dp for the title: a long
  // Spanish name, or a larger font, shrinks rather than wrapping under them.
  it('keeps the title to one line that shrinks to fit beside the controls', async () => {
    await renderWithProviders(<TabHeader title="Nutrición" />);
    const title = screen.getByRole('header');
    expect(title.props.numberOfLines).toBe(1);
    expect(title.props.adjustsFontSizeToFit).toBe(true);
  });

  // The knowledge base left the tab bar (2026-12-01): every tab's book opens it, and the
  // quick answers that glyph used to open are its first entry.
  it('opens the beta panel and the knowledge base', async () => {
    await renderWithProviders(<TabHeader title="Home" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Beta program' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Guides & tools' }));
    expect(mockPush.mock.calls).toEqual([['/beta'], ['/explore']]);
  });
});
