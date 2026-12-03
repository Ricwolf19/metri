import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import Nutrition from '@/app/(tabs)/nutrition';
import type { BodyGoal } from '@/db/schema';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here. A lifter with an empty diary; the phase is the test's to give or withhold.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    ...jest.requireActual<object>('expo-router'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useLocalSearchParams: () => ({}),
    useNavigation: () => ({ addListener: () => () => {}, isFocused: () => true }),
    useRouter: () => ({ push: mockPush, navigate: () => {}, back: () => {} }),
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
    user: { id: 'u1', authKind: 'local', plan: 'free', onboardedAt: new Date(), sex: 'male' },
    isLocalOnly: true,
  }),
}));
jest.mock('@/components/TabScreen', () => ({
  TabScreen: ({ children }: { children: React.ReactNode }) => children,
}));
// Sentry starts a cleanup interval at import that would outlive the test.
jest.mock('@/lib/telemetry', () => ({ captureError: jest.fn() }));
// The app's providers above the tab: what the cards ask of them is not this test's subject.
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useDialog: () => ({ confirm: jest.fn(), show: jest.fn(), isOpen: () => false }),
  useToast: () => ({ success: jest.fn(), error: jest.fn(), info: jest.fn() }),
}));
// The body log is the phase's source: the test sets the running one, or none.
let mockGoal: BodyGoal | null = null;
jest.mock('@/features/body/useBodyLog', () => ({
  ...jest.requireActual<object>('@/features/body/useBodyLog'),
  useBodyLog: () => ({
    goal: mockGoal,
    today: '2026-12-02',
    calendar: [],
    currentWeek: 0,
    thisWeek: null,
    latestWeighIn: null,
  }),
}));

const CUT: BodyGoal = {
  id: 'g1',
  userId: 'u1',
  phase: 'cut',
  startDate: '2026-11-30',
  startWeightKg: 82,
  rateKgPerWeek: -0.5,
  durationWeeks: 12,
  checkinWeekday: 2,
  trainingLevel: null,
  bodyFatPctAtStart: 18,
  tdeeAtStart: 2700,
  targetKcal: 2150,
  proteinG: 170,
  fatG: 65,
  carbsG: 220,
  adjustments: [],
  endedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

/** The section headings, in screen order, once the blocks below the fold have mounted. */
const headings = async (): Promise<string[]> => {
  await screen.findByText('Reports', {}, { timeout: 3000 });
  return screen.getAllByRole('header').map((h) => {
    const label = h.props.children as unknown;
    return typeof label === 'string' ? label : String(label);
  });
};

const SECTIONS = ['Start your phase', 'Today', 'Phase & targets', 'Reports'];

/** The reports' heading and the data row after them, in screen order, once the row mounts. */
const tabEnd = async (): Promise<unknown[]> => {
  await screen.findByText('Your food data', {}, { timeout: 3000 });
  return screen.getAllByText(/^(Reports|Your food data)$/).map((n) => n.props.children);
};

describe('the Nutrition tab', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockGoal = null;
    jest.clearAllMocks();
  });

  // Owner's call, 2026-12-02: a pending phase sits almost at the top, the reports after the
  // day; 2026-12-03: the food data, one row, closes the tab.
  it('leads with the way into a phase when none is running, and ends on the data row', async () => {
    await renderWithProviders(<Nutrition />);
    const order = (await headings()).filter((h) => SECTIONS.includes(h));
    // Owner's call, 2026-12-02: with no phase the start card is all the tab says about
    // phases; the phase's own section waits for one.
    expect(order).toEqual(['Start your phase', 'Today', 'Reports']);
    expect(await tabEnd()).toEqual(['Reports', 'Your food data']);
    // One row: its options wait in its sheet.
    expect(screen.queryByText('Import food history (.csv or .json)')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Set up a phase' }));
    expect(mockPush).toHaveBeenCalledWith('/body/goal');
  });

  it('starts the phase from the numbers it plans on, and says where a missing one comes from', async () => {
    await renderWithProviders(<Nutrition />);
    await headings();
    expect(screen.getByText('Weight')).toBeTruthy();
    expect(screen.getByText('Maintenance')).toBeTruthy();
    expect(screen.getByText('Body fat')).toBeTruthy();
    // No weigh-in and no maintenance yet: each says how to get it before the steps ask.
    expect(screen.getByText(/Log a weigh-in first/)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Open the BMR calculator' }));
    expect(mockPush).toHaveBeenCalledWith('/calculators/tdee');
  });

  it('opens on today once a phase runs, its targets right after the day', async () => {
    mockGoal = CUT;
    await renderWithProviders(<Nutrition />);
    const order = (await headings()).filter((h) => SECTIONS.includes(h));
    expect(order).toEqual(['Today', 'Phase & targets', 'Reports']);
    expect(await tabEnd()).toEqual(['Reports', 'Your food data']);
    expect(screen.queryByText('Start your phase')).toBeNull();
  });

  // A copy may land up to a month ahead: the day it lands on must be reachable to see it.
  it('steps ahead to the days a copy may land on, and back to today', async () => {
    await renderWithProviders(<Nutrition />);
    const next = screen.getByRole('button', { name: 'Next day' });
    expect(next.props.accessibilityState?.disabled).toBeFalsy();
    await fireEvent.press(next);
    expect(screen.queryByRole('header', { name: 'Today' })).toBeNull();
    // 31 days ahead is the last: the arrow stops there.
    for (let i = 0; i < 40; i += 1) {
      await fireEvent.press(screen.getByRole('button', { name: 'Next day' }));
    }
    expect(
      screen.getByRole('button', { name: 'Next day' }).props.accessibilityState?.disabled,
    ).toBe(true);
    await fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByRole('header', { name: 'Today' })).toBeTruthy();
  });
});
