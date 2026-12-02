import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import FoodIdeas from '@/app/food/ideas';
import { MEAL_SEEDS } from '@/features/nutrition/meals';
import { fitPlan, PLAN_SEEDS } from '@/features/nutrition/plans';
import type { Targets } from '@/features/nutrition/reports';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: () => {},
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: () => {}, push: mockPush }),
}));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
// The running phase's targets: the test gives them or withholds them.
let mockTargets: Targets | null = null;
jest.mock('@/features/nutrition/useDayTargets', () => ({ useDayTargets: () => mockTargets }));

const TARGETS: Targets = { kcal: 2350, proteinG: 170, carbsG: 250, fatG: 75 };

describe('the meal ideas screen', () => {
  let consoleError: jest.SpiedFunction<typeof console.error>;
  beforeEach(() => {
    settings.setLocale('en');
    mockTargets = null;
    jest.clearAllMocks();
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => consoleError.mockRestore());

  // On the emulator the list raised React's "unique key" LogBox error: each meal row
  // came out of a render helper without a key.
  it('lists every meal idea with a key of its own', async () => {
    await renderWithProviders(<FoodIdeas />);
    expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(MEAL_SEEDS.length);
    const keyWarnings = consoleError.mock.calls.filter((args: unknown[]) =>
      args.some((a) => typeof a === 'string' && a.includes('unique "key"')),
    );
    expect(keyWarnings).toEqual([]);
  });

  // Owner's call, 2026-12-02: a plan is fitted to the lifter, or says how it could be.
  it('shows the plans as examples, and the way to fit them, while no phase runs', async () => {
    await renderWithProviders(<FoodIdeas />);
    expect(screen.getByText('Set your targets to fit these plans to you')).toBeTruthy();
    expect(screen.getAllByText(/An example day/)).toHaveLength(PLAN_SEEDS.length);
    await fireEvent.press(screen.getByRole('button', { name: 'Set up a phase' }));
    expect(mockPush).toHaveBeenCalledWith('/body/goal');
  });

  it("fits every plan to the phase's calories and says to what", async () => {
    mockTargets = TARGETS;
    await renderWithProviders(<FoodIdeas />);
    expect(screen.queryByText('Set your targets to fit these plans to you')).toBeNull();
    expect(screen.getAllByText(/Adjusted to your 2,350 kcal/)).toHaveLength(PLAN_SEEDS.length);
    for (const plan of PLAN_SEEDS) {
      const kcal = Math.round(fitPlan(plan, TARGETS.kcal).totals.kcal).toLocaleString('en-US');
      expect(screen.getAllByText(kcal).length).toBeGreaterThan(0);
    }
  });
});
