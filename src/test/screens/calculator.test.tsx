import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { ToastProvider } from '@/components/ui';
import { Calculator } from '@/features/calculators/components/Calculator';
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
    settings.setUnits('kg');
    storage.remove(SettingKeys.equipmentUnits);
    jest.clearAllMocks();
  });

  const sliders = () =>
    screen
      .getAllByRole('adjustable')
      .map((s) => [s.props.accessibilityLabel, s.props.accessibilityValue?.text]);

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

  // As on metrifitness.com: a field says what its value is and where to find it.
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

  // The chip keeps the field focused (taps persist over the keyboard), so the number typed
  // there stayed its draft, and leaving the field wrote it back over the chip's.
  it('keeps a quick value picked while a number is being typed', async () => {
    await open('plates');
    const target = () => screen.getByLabelText('Target weight (kg)');
    await fireEvent(target(), 'focus');
    await fireEvent.changeText(target(), '123');
    await fireEvent.press(screen.getByText('140 kg'));
    expect(target().props.value).toBe('140');
    await fireEvent(target(), 'blur');
    expect(sliders()[0]).toEqual(['Target weight', '140 kg']);
  });

  // Owner's call, 2026-12-01: the calculators follow the lifter's units.
  it('weighs and measures a body in pounds and inches', async () => {
    settings.setUnits('lb');
    await open('bmi');
    expect(sliders()).toEqual([
      ['Height', '71 in'],
      ['Weight', '180 lb'],
    ]);
    // 180 lb at 71 in is 81.6 kg at 180.3 cm; the healthy range is written in pounds.
    expect(screen.getAllByText('25.1').length).toBeGreaterThan(0);
    expect(screen.getByText('132.7–178.6 lb')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    expect(sliders()[1]).toEqual(['Weight', '181 lb']);
  });

  it("estimates a max on the gym's pounds", async () => {
    storage.set(SettingKeys.equipmentUnits, 'lb');
    await open('onerm');
    expect(sliders()[0]).toEqual(['Weight', '225 lb']);
    expect(screen.getAllByText('262.5').length).toBeGreaterThan(0);
    expect(screen.getAllByText('236.3 lb').length).toBeGreaterThan(0);
  });

  it('rewrites the open calculator when the unit changes, keeping the numbers', async () => {
    await open('bmi');
    await act(() => settings.setUnits('lb'));
    expect(sliders()).toEqual([
      ['Height', '70.87 in'],
      ['Weight', '176.37 lb'],
    ]);
    // The same body: the same BMI.
    expect(screen.getAllByText('24.7').length).toBeGreaterThan(0);
    await act(() => settings.setUnits('kg'));
    expect(sliders()).toEqual([
      ['Height', '180 cm'],
      ['Weight', '80 kg'],
    ]);
  });
});
