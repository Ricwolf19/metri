import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { ToastProvider } from '@/components/ui';
import { Calculator } from '@/features/calculators/components/Calculator';
import type { CalcFacts } from '@/features/calculators/prefill';
import { SettingKeys, settings, storage } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

// Screens live in `src/app`, where Expo Router would read a test file as a route: their
// tests sit here.
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The gesture handler's native module is not registered under Jest: its own mock stands in.
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: () => {}, push: () => {} }),
}));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [] }) }));
jest.mock('@/features/calculators/history.repo', () => ({
  calculationHistoryQuery: () => null,
  keptValue: () => '',
  recordCalculation: () => {},
}));
jest.mock('@/features/calculators/energy-snapshot.repo', () => ({ storeEnergySnapshot: () => {} }));
// A lifter on this phone, whose data the calculator opens on.
jest.mock('@/features/auth/auth-context', () => ({
  useAuth: () => ({ user: { id: 'u1' }, updateMyProfile: () => {}, reload: () => {} }),
}));
let mockFacts: CalcFacts | null = null;
jest.mock('@/features/calculators/facts.repo', () => ({ readCalcFacts: () => mockFacts }));
const mockAnnounce = jest.fn();
jest.mock('@/lib/announce', () => ({ announce: (m: string) => mockAnnounce(m) }));

const NONE: CalcFacts = {
  sex: null,
  age: null,
  heightCm: null,
  weightKg: null,
  bodyFatPct: null,
  activity: null,
  bmrFormula: null,
  maintenanceKcal: null,
  restingHr: null,
  waistCm: null,
  neckCm: null,
  hipsCm: null,
  goal: null,
  targetWeightKg: null,
  rateKgPerWeek: null,
};

const NOTICE = 'Filled in from your profile and latest logs. Edit anything below.';
const TAG = 'From your data';

const open = (id: Parameters<typeof Calculator>[0]['id']) =>
  renderWithProviders(
    <ToastProvider>
      <Calculator id={id} />
    </ToastProvider>,
  );

const sliders = () =>
  screen
    .getAllByRole('adjustable')
    .map((s) => [s.props.accessibilityLabel, s.props.accessibilityValue?.text]);

describe('a calculator opened on the lifter data', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setUnits('kg');
    storage.remove(SettingKeys.equipmentUnits);
    mockFacts = { ...NONE, heightCm: 165, weightKg: 62.4 };
    jest.clearAllMocks();
  });

  it('says so above the inputs and tags each field it filled', async () => {
    await open('bmi');
    expect(sliders()).toEqual([
      ['Height', '165 cm'],
      ['Weight', '62.4 kg'],
    ]);
    expect(screen.getByText(NOTICE)).toBeTruthy();
    expect(screen.getAllByText(TAG)).toHaveLength(2);
  });

  it('takes a field off once the lifter edits it, the notice with the last one', async () => {
    await open('bmi');
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    expect(screen.getAllByText(TAG)).toHaveLength(1);
    expect(screen.getByText(NOTICE)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Decrease Height' }));
    expect(screen.queryAllByText(TAG)).toHaveLength(0);
    expect(screen.queryByText(NOTICE)).toBeNull();
  });

  it('puts what it filled back on the defaults, keeping an edit, and says so', async () => {
    await open('bmi');
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Use defaults' }));
    // The height goes back to the calculator's 180 cm; the weight the lifter stepped (0.5 kg) stays.
    expect(sliders()).toEqual([
      ['Height', '180 cm'],
      ['Weight', '62.9 kg'],
    ]);
    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(screen.queryAllByText(TAG)).toHaveLength(0);
    expect(mockAnnounce).toHaveBeenCalledWith('The fields are back on their defaults.');
  });

  it("uses the defaults of the lifter's units", async () => {
    settings.setUnits('lb');
    await open('bmi');
    expect(sliders()).toEqual([
      ['Height', '64.96 in'],
      ['Weight', '137.57 lb'],
    ]);
    await fireEvent.press(screen.getByRole('button', { name: 'Use defaults' }));
    expect(sliders()).toEqual([
      ['Height', '71 in'],
      ['Weight', '180 lb'],
    ]);
  });

  it('hides the notice on close and keeps every value and tag', async () => {
    await open('bmi');
    // Named for what it does: a bare "Close" read as closing the calculator.
    await fireEvent.press(screen.getByRole('button', { name: 'Hide this note' }));
    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(screen.getAllByText(TAG)).toHaveLength(2);
    expect(sliders()).toEqual([
      ['Height', '165 cm'],
      ['Weight', '62.4 kg'],
    ]);
  });

  it('says nothing when no fact fits the calculator', async () => {
    await open('onerm');
    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(screen.queryAllByText(TAG)).toHaveLength(0);
  });

  it('marks a choice filled in, until another is picked', async () => {
    mockFacts = { ...NONE, sex: 'female' };
    await open('idealweight');
    expect(screen.getAllByText(TAG)).toHaveLength(1);
    await fireEvent.press(screen.getByText('Female'));
    // Picking the value it already holds is no edit.
    expect(screen.getAllByText(TAG)).toHaveLength(1);
    await fireEvent.press(screen.getByText('Male'));
    expect(screen.queryAllByText(TAG)).toHaveLength(0);
  });
});
