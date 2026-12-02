import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import BodyGoalEditor from '@/app/body/goal';
import type { NewGoal } from '@/features/body/body-goals.repo';
import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here. A lifter with a full profile and no phase running; nothing is written.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: () => {},
  useNavigation: () => ({ addListener: () => () => {}, isFocused: () => true }),
  useRouter: () => ({ push: mockPush, back: mockBack }),
}));
jest.mock('@/db/client', () => {
  const chain: object = new Proxy(() => chain, {
    get: (_target, key) => (key === 'then' ? undefined : chain),
    apply: () => chain,
  });
  return { db: chain, sqlite: {} };
});
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [], updatedAt: 1 }) }));
const mockStart = jest.fn<(userId: string, input: NewGoal) => void>();
jest.mock('@/features/body/body-goals.repo', () => ({
  ...jest.requireActual<object>('@/features/body/body-goals.repo'),
  startGoal: (userId: string, input: NewGoal) => mockStart(userId, input),
}));
let mockTdee: number | null = 2600;
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({
    user: {
      id: 'u1',
      sex: 'male',
      weightKg: 80,
      heightCm: 180,
      bodyFatPct: 20,
      tdee: mockTdee,
      bmr: mockTdee ? 1800 : null,
    },
  }),
}));
jest.mock('@/features/body/useBodyLog', () => ({
  ...jest.requireActual<object>('@/features/body/useBodyLog'),
  useBodyLog: () => ({
    goal: null,
    today: '2026-12-02',
    calendar: [],
    currentWeek: 0,
    thisWeek: null,
    latestWeighIn: null,
  }),
}));

const next = () => fireEvent.press(screen.getByRole('button', { name: 'Next' }));

describe('starting a phase, step by step', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setUnits('kg');
    mockTdee = 2600;
    jest.clearAllMocks();
  });

  it('opens on the phase, the one body fat points to tagged and chosen, with its guides', async () => {
    await renderWithProviders(<BodyGoalEditor />);
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
    expect(screen.getByText('What do you want to do?')).toBeTruthy();
    // 20 % body fat for a man reads as a cut first.
    expect(screen.getByRole('radio', { checked: true, name: /^Cut/ })).toBeTruthy();
    expect(screen.getByText('Suggested')).toBeTruthy();
    expect(screen.getByText('Cut, bulk or maintain?')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
  });

  it('asks a cut where it ends and how fast, with the phase chosen kept in sight', async () => {
    await renderWithProviders(<BodyGoalEditor />);
    await next();
    expect(screen.getByText('Step 2 of 4')).toBeTruthy();
    expect(screen.getByText('Where do you want to get, and how fast?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Phase: Cut' })).toBeTruthy();
    // A tap on what was chosen goes back to choose again.
    await fireEvent.press(screen.getByRole('button', { name: 'Phase: Cut' }));
    expect(screen.getByText('Step 1 of 4')).toBeTruthy();
  });

  it('asks a hold only for how long', async () => {
    await renderWithProviders(<BodyGoalEditor />);
    await fireEvent.press(screen.getByRole('radio', { name: /^Maintain/ }));
    await next();
    expect(screen.getByText('For how long?')).toBeTruthy();
    expect(screen.queryByText('Pace')).toBeNull();
    expect(screen.getByText('Measuring progress')).toBeTruthy();
  });

  it('stops at the targets until maintenance calories are known', async () => {
    mockTdee = null;
    await renderWithProviders(<BodyGoalEditor />);
    await next();
    await next();
    expect(screen.getByText('Step 3 of 4')).toBeTruthy();
    expect(screen.getAllByText(/Calculate them first/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('reviews every choice and starts the phase the steps describe', async () => {
    await renderWithProviders(<BodyGoalEditor />);
    await fireEvent.press(screen.getByRole('radio', { name: /^Maintain/ }));
    await next();
    await next();
    expect(screen.getByText("What you'll eat each day")).toBeTruthy();
    await next();
    expect(screen.getByText('Check it and start')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Phase: Maintain' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Length: 12 weeks' })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Start phase' }));
    expect(mockStart).toHaveBeenCalledTimes(1);
    const [userId, input] = mockStart.mock.calls[0];
    expect(userId).toBe('u1');
    expect(input).toMatchObject({
      phase: 'maintain',
      startDate: '2026-12-02',
      startWeightKg: 80,
      rateKgPerWeek: 0,
      durationWeeks: 12,
      checkinWeekday: 2,
      trainingLevel: null,
      tdeeAtStart: 2600,
      targetKcal: 2600,
    });
    expect(mockBack).toHaveBeenCalledTimes(1);
  });
});
