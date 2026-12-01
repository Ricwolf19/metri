import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { ToastProvider } from '@/components/ui';
import { Calculator } from '@/features/calculators/components/Calculator';
import { settings } from '@/lib/storage';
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
const mockPush = jest.fn();
// A screen rendered here is the one in focus: its focus effect runs as a plain effect.
jest.mock('expo-router', () => ({
  ...jest.requireActual<object>('expo-router'),
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual<typeof import('react')>('react').useEffect(effect, [effect]),
  useNavigation: () => ({ addListener: () => () => {} }),
  useRouter: () => ({ back: () => {}, push: mockPush }),
}));
jest.mock('@/db/client', () => ({ db: {}, sqlite: {} }));
jest.mock('@/db/useLiveQuery', () => ({ useLiveQuery: () => ({ data: [] }) }));
jest.mock('@/features/calculators/history.repo', () => ({
  calculationHistoryQuery: () => null,
  keptValue: () => '',
  recordCalculation: () => {},
}));
jest.mock('@/features/calculators/facts.repo', () => ({ readCalcFacts: () => null }));
jest.mock('@/features/calculators/energy-snapshot.repo', () => ({ storeEnergySnapshot: () => {} }));
// No one signed in: every field opens on its default.
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: null }) }));

const open = (id: Parameters<typeof Calculator>[0]['id']) =>
  renderWithProviders(
    <ToastProvider>
      <Calculator id={id} />
    </ToastProvider>,
  );

describe('a calculator', () => {
  beforeEach(() => {
    settings.setLocale('en');
    jest.clearAllMocks();
  });

  // Owner's call, 2026-12-01: every value that goes up and down is the web's field.
  it('gives every number field a slider over its range', async () => {
    await open('bmi');
    const sliders = screen.getAllByRole('adjustable');
    expect(sliders.map((s) => s.props.accessibilityLabel)).toEqual(['Height', 'Weight']);
    expect(sliders[1].props.accessibilityValue).toEqual({ text: '80 kg' });
  });

  it('works the result out again from a step', async () => {
    await open('bmi');
    // The result, as the big number and on its scale.
    expect(screen.getAllByText('24.7').length).toBeGreaterThan(0);
    for (let i = 0; i < 4; i++)
      await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    // 82 kg at 180 cm.
    expect(screen.getAllByText('25.3').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('24.7')).toHaveLength(0);
  });

  it('works it out from the slider, a screen reader swipe a step', async () => {
    await open('bmi');
    const height = screen.getAllByRole('adjustable')[0];
    await fireEvent(height, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(screen.getAllByRole('adjustable')[0].props.accessibilityValue).toEqual({
      text: '179 cm',
    });
    // 80 kg at 179 cm.
    expect(screen.getAllByText('25').length).toBeGreaterThan(0);
    expect(screen.queryAllByText('24.7')).toHaveLength(0);
  });

  // As on metri.info: a field says what its value is and where to find it.
  it('links the calories to the calculator that finds them', async () => {
    await open('macros');
    expect(screen.getByText('Your daily maintenance calories (TDEE).')).toBeTruthy();
    await fireEvent.press(screen.getByText('Find yours with the TDEE calculator.'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/calculators/[id]',
      params: { id: 'tdee' },
    });
  });

  it('switches to the formula that reads body fat in one tap, then offers it no more', async () => {
    await open('tdee');
    const bodyFat = () => screen.getByLabelText('Body fat (%)');
    expect(bodyFat().props.editable).toBe(false);
    await fireEvent.press(screen.getByText('Use Katch-McArdle'));
    expect(bodyFat().props.editable).not.toBe(false);
    expect(screen.queryByText('Use Katch-McArdle')).toBeNull();
  });

  it('sets a value from its quick values', async () => {
    await open('plates');
    await fireEvent.press(screen.getByText('140 kg'));
    expect(screen.getAllByRole('adjustable')[0].props.accessibilityValue).toEqual({
      text: '140 kg',
    });
  });
});
