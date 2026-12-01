import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import Home from '@/app/(tabs)/index';
import { getDocById } from '@/features/docs';
import { PHASE_GUIDES } from '@/features/home/guides';
import { MEALS } from '@/features/nutrition/diary';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here. Only what the page reads is stubbed — a lifter with an empty diary and no
// program; every query answers empty.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
const mockNavigate = jest.fn();
// A screen rendered here is the one in focus: its focus effect runs as a plain effect.
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useLocalSearchParams: () => ({}),
    useNavigation: () => ({ addListener: () => () => {}, isFocused: () => true }),
    useRouter: () => ({ push: mockPush, navigate: mockNavigate, back: () => {} }),
  };
});
// The query builders run against a database that answers every chain with itself.
jest.mock('@/db/client', () => {
  const chain: object = new Proxy(() => chain, {
    get: (_target, key) => (key === 'then' ? undefined : chain),
    apply: () => chain,
  });
  return { db: chain, sqlite: {} };
});
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [], updatedAt: 1 }) }));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({
    user: { id: 'u1', authKind: 'remote', plan: 'free', onboardedAt: new Date() },
    isLocalOnly: false,
  }),
}));
// The tab frame and the overlays that open once are tested on their own.
jest.mock('@/components/TabScreen', () => ({
  TabScreen: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/features/premium/PremiumIntroModal', () => ({ PremiumIntroModal: () => null }));
jest.mock('@/features/release/components/HomeUpdateCard', () => ({ HomeUpdateCard: () => null }));
jest.mock('@/features/widget/pin', () => ({ pinWidget: async () => true }));
// The day sheet reaches the notification scheduler, whose module registers a push-token
// listener at import that outlives the test; its own behaviour is not Home's.
jest.mock('@/features/training/components/DayDetailSheet', () => ({ DayDetailSheet: () => null }));

describe('Home', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Owner's call, 2026-12-01: the page people stay on, in the order a day uses it.
  it('reads top to bottom as food, training, calendar, photos, then the carousel', async () => {
    await renderWithProviders(<Home />);
    const headers = screen.getAllByRole('header').map((h) => h.props.children as string);
    expect(headers).toEqual(['Food today', 'Next training', 'Calendar', 'Photos', 'For you']);
  });

  // The quick actions and their customize screen are gone, and so are the banners.
  it('carries no quick actions and no standalone banners', async () => {
    await renderWithProviders(<Home />);
    expect(screen.queryByText('Quick actions')).toBeNull();
    expect(screen.queryByText('Customize')).toBeNull();
    expect(screen.queryByText('Energy expenditure')).toBeNull();
  });

  it("logs food straight into a meal of today's diary", async () => {
    await renderWithProviders(<Home />);
    expect(screen.getAllByRole('button', { name: /^Add to / })).toHaveLength(MEALS.length);
    await fireEvent.press(screen.getByRole('button', { name: 'Add to Dinner' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/food/add',
      params: { meal: 'dinner', date: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) },
    });
  });

  it('sends a lifter with no program to the Train tab, switched to rather than pushed', async () => {
    await renderWithProviders(<Home />);
    await fireEvent.press(screen.getByRole('button', { name: 'Choose a program' }));
    expect(mockNavigate).toHaveBeenCalledWith('/training');
    expect(mockPush).not.toHaveBeenCalled();
  });

  // The docs and widget promos folded into it; the guides follow the phase (none here).
  it('ends on a carousel of guides to start with, a tip and the knowledge base', async () => {
    await renderWithProviders(<Home />);
    await fireEvent(screen.getByTestId('carousel'), 'layout', {
      nativeEvent: { layout: { width: 340, height: 200, x: 0, y: 0 } },
    });
    expect(screen.getAllByText('Guide · To start')).toHaveLength(2);
    // Which two moves on each day; they always come from the starter list.
    const starters = PHASE_GUIDES.none.map((id) => getDocById('en', id)?.title ?? id);
    expect(starters.filter((title) => screen.queryByText(title))).toHaveLength(2);
    expect(screen.getByText('metri tip')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /^Guides & tools\. Learn before/ }));
    expect(mockPush).toHaveBeenCalledWith('/explore');
  });

  it('opens the week strip into the month and back', async () => {
    await renderWithProviders(<Home />);
    await fireEvent.press(screen.getByRole('button', { name: 'Month' }));
    expect(screen.getByRole('button', { name: 'Previous month' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Weeks' }));
    expect(screen.queryByRole('button', { name: 'Previous month' })).toBeNull();
  });
});
