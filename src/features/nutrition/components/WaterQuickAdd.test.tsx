import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { WaterQuickAdd } from './WaterQuickAdd';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The card's own reads are stubbed: the drinks of the day and the kept hydration run.
type Drink = { id: string; ml: number };
let mockDrinks: Drink[] = [];
let mockKept: { inputs: Record<string, number | string> }[] = [];
jest.mock('@/db/useLiveQuery', () => ({
  useLiveQuery: (query: string) => ({ data: query === 'drinks' ? mockDrinks : mockKept }),
}));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/features/calculators/history.repo', () => ({ calculationHistoryQuery: () => 'kept' }));
const mockAdd = jest.fn();
const mockDelete = jest.fn();
jest.mock('../water.repo', () => ({
  dayWaterQuery: () => 'drinks',
  addWater: (...args: unknown[]) => mockAdd(...args),
  deleteWater: (...args: unknown[]) => mockDelete(...args),
}));
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u-1', weightKg: null, activityLevel: null } }),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useRouter: () => ({ push: mockPush, back: () => {} }),
}));
const mockAnnounce = jest.fn();
jest.mock('@/lib/announce', () => ({ announce: (m: string) => mockAnnounce(m) }));

const render = () => renderWithProviders(<WaterQuickAdd userId="u-1" date="2026-12-01" />);

describe('WaterQuickAdd', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
    mockDrinks = [];
    mockKept = [];
  });

  it("adds a glass to the card's day and says so", async () => {
    await render();
    await fireEvent.press(screen.getByText('+250 ml'));
    expect(mockAdd).toHaveBeenCalledWith('u-1', '2026-12-01', 250);
    expect(mockAnnounce).toHaveBeenCalledWith('250 ml of water added.');
  });

  it('shows the day against the default target while the weight is unknown', async () => {
    mockDrinks = [
      { id: 'd2', ml: 500 },
      { id: 'd1', ml: 750 },
    ];
    await render();
    expect(screen.getByText('1.25')).toBeTruthy();
    expect(screen.getByText('of 2 L')).toBeTruthy();
    expect(screen.getByText('0.75 L to go')).toBeTruthy();
    expect(screen.getByText(/Eight glasses/)).toBeTruthy();
  });

  // 3 ml short of 2 L wrote "0 L to go" beside a full bar.
  it('calls the target reached once what is left rounds to nothing', async () => {
    mockDrinks = [
      { id: 'd2', ml: 1000 },
      { id: 'd1', ml: 997 },
    ];
    await render();
    expect(screen.getByText('Target reached')).toBeTruthy();
    expect(screen.queryByText(/to go/)).toBeNull();
  });

  it('reads the target from a kept hydration run', async () => {
    mockKept = [{ inputs: { weight: 80, activity: 'moderate' } }];
    await render();
    // 80 kg × 35 ml + 500 ml for moderate activity.
    expect(screen.getByText('of 3.3 L')).toBeTruthy();
    expect(screen.getByText(/result you kept/)).toBeTruthy();
  });

  it('takes back the newest drink only', async () => {
    mockDrinks = [
      { id: 'newest', ml: 500 },
      { id: 'older', ml: 250 },
    ];
    await render();
    await fireEvent.press(screen.getByLabelText('Remove the last 500 ml'));
    expect(mockDelete).toHaveBeenCalledWith('newest');
    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it('opens the hydration calculator', async () => {
    await render();
    await fireEvent.press(screen.getByText('Hydration calculator'));
    expect(mockPush).toHaveBeenCalledWith('/calculators/water');
  });
});
