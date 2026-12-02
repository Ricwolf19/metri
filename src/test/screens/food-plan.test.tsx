import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import PlanDetail from '@/app/food/plan/[id]';
import { fitPlan, planById } from '@/features/nutrition/plans';
import type { Targets } from '@/features/nutrition/reports';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here. Nothing is written: the diary's writer is the test's.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: () => {},
  useLocalSearchParams: () => ({ id: 'metri-plate' }),
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: () => {}, push: mockPush }),
}));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: { id: 'u1' } }) }));
let mockTargets: Targets | null = null;
jest.mock('@/features/nutrition/useDiary', () => ({ usePhaseTargets: () => mockTargets }));
type Logged = { date: string; meal: string; items: { foodId: string; grams: number }[] };
// One call per write: the day's meals go in one transaction.
const mockAdd = jest.fn<(userId: string, meals: Logged[]) => void>();
jest.mock('@/features/nutrition/food-log.repo', () => ({
  addMealsEntries: (userId: string, meals: Logged[]) => mockAdd(userId, meals),
}));
const mockToast = { success: jest.fn(), error: jest.fn(), info: jest.fn() };
jest.mock('@/components/ui', () => ({
  ...jest.requireActual<object>('@/components/ui'),
  useToast: () => mockToast,
}));

const TARGETS: Targets = { kcal: 2350, proteinG: 170, carbsG: 250, fatG: 75 };
const plate = planById('metri-plate')!;
const gramsLogged = () =>
  mockAdd.mock.calls.flatMap(([, meals]) => meals.flatMap((e) => e.items.map((i) => i.grams)));

describe('a day plan', () => {
  beforeEach(() => {
    settings.setLocale('en');
    mockTargets = null;
    jest.clearAllMocks();
  });

  it('logs the day it shows, fitted to the phase', async () => {
    mockTargets = TARGETS;
    await renderWithProviders(<PlanDetail />);
    const fitted = fitPlan(plate, TARGETS.kcal);
    // The key number, and again in the table's calories row.
    const kcal = Math.round(fitted.totals.kcal).toLocaleString('en-US');
    expect(screen.getAllByText(kcal)).toHaveLength(2);
    expect(screen.getByText('Adjusted to your 2,350 kcal')).toBeTruthy();
    // The macros read against the phase's: the target column holds them.
    expect(screen.getByText('170')).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Log this day' }));
    // Every meal of the day in ONE write.
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockAdd.mock.calls[0][1].map((m) => m.meal)).toEqual(fitted.meals.map((m) => m.slot));
    expect(gramsLogged()).toEqual(fitted.meals.flatMap((m) => m.items.map((i) => i.grams)));
    expect(mockToast.success).toHaveBeenCalledWith(
      'Day logged, fitted to your 2,350 kcal. Change any amount from your diary.',
    );
  });

  it('logs the example as written without a phase, and offers the way to fit it', async () => {
    await renderWithProviders(<PlanDetail />);
    expect(screen.getByText('Set your targets to fit this plan to you')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Set up a phase' }));
    expect(mockPush).toHaveBeenCalledWith('/body/goal');

    await fireEvent.press(screen.getByRole('button', { name: 'Log this day' }));
    const asWritten = fitPlan(plate, null);
    expect(gramsLogged()).toEqual(asWritten.meals.flatMap((m) => m.items.map((i) => i.grams)));
  });

  // A double tap, or a second press before the screen is gone, logged the day twice.
  it('logs the day once however often the button is pressed', async () => {
    await renderWithProviders(<PlanDetail />);
    const log = screen.getByRole('button', { name: 'Log this day' });
    await fireEvent.press(log);
    await fireEvent.press(log);
    expect(mockAdd).toHaveBeenCalledTimes(1);
    expect(mockToast.success).toHaveBeenCalledTimes(1);
  });

  it('opens a meal at the plan’s amounts', async () => {
    mockTargets = TARGETS;
    await renderWithProviders(<PlanDetail />);
    await fireEvent.press(screen.getByRole('button', { name: /^Lunch/ }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/food/meal/[id]',
      params: { id: 'chicken-quinoa-salad', slot: 'lunch', plan: 'metri-plate' },
    });
  });
});
