import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';

import { ToastProvider } from '@/components/ui';
import { Calculator } from '@/features/calculators/components/Calculator';
import type { CalcConfig } from '@/features/calculators/types';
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
jest.mock('@/features/calculators/facts.repo', () => ({ readCalcFacts: () => null }));
jest.mock('@/features/calculators/energy-snapshot.repo', () => ({ storeEnergySnapshot: () => {} }));
jest.mock('@/features/auth/auth-context', () => ({ useAuth: () => ({ user: null }) }));
// No shipped field carries both quick values and a formula that ignores it, so the plate
// calculator's bar stands in for one: in use only on a pound rack.
jest.mock('@/features/calculators/configs/strength', () => {
  const actual = jest.requireActual<{ plates: CalcConfig }>(
    '@/features/calculators/configs/strength',
  );
  return {
    ...actual,
    plates: {
      ...actual.plates,
      fields: actual.plates.fields.map((f) =>
        f.name === 'bar' ? { ...f, usedWhen: { field: 'rack', values: ['lb'] } } : f,
      ),
    },
  };
});

const open = () =>
  renderWithProviders(
    <ToastProvider>
      <Calculator id="plates" />
    </ToastProvider>,
  );

const group = (label: string) => screen.getByLabelText(`Quick values for ${label}`);
const barChip = (name: string) =>
  within(group('Bar weight')).getByRole('button', { name: `${name} kg` });
const barSlider = () => screen.getAllByRole('adjustable')[1];

describe("a calculator's quick values", () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setUnits('kg');
    storage.remove(SettingKeys.equipmentUnits);
  });

  it('name the field they fill', async () => {
    await open();
    expect(group('Target weight')).toBeTruthy();
    expect(group('Bar weight')).toBeTruthy();
  });

  // As the field they fill: shown but inert, and said to be, while the formula ignores it.
  it('follow their field: inert while it is not in use', async () => {
    await open();
    expect(barSlider().props.accessibilityLabel).toBe('Bar weight');
    expect(barChip('15').props.accessibilityState).toEqual({ selected: false, disabled: true });
    await fireEvent.press(barChip('15'));
    expect(barSlider().props.accessibilityValue).toEqual({ text: '20 kg' });
    // The target's chips, whose field is in use, still pick.
    const target = within(group('Target weight')).getByRole('button', { name: '140 kg' });
    expect(target.props.accessibilityState).toEqual({ selected: false, disabled: false });
  });

  it('come back with their field', async () => {
    await open();
    await fireEvent.press(screen.getByText(/^lb plates/));
    expect(barChip('15').props.accessibilityState).toEqual({ selected: false, disabled: false });
    await fireEvent.press(barChip('15'));
    expect(barSlider().props.accessibilityValue).toEqual({ text: '15 kg' });
  });
});
