import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { renderWithProviders } from '@/test/render';

import { OptionSheet } from './OptionSheet';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));
jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual<{ default: object }>('react-native-safe-area-context/jest/mock').default,
);
// The gesture handler's native module is not registered under Jest (Sheet.test.tsx).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, right: 0, bottom: 34, left: 0 },
};

const ITEMS = [
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
] as const;

const open = (onChange = jest.fn()) =>
  renderWithProviders(
    <SafeAreaProvider initialMetrics={METRICS}>
      <OptionSheet
        visible
        onClose={jest.fn()}
        label="Equipment"
        items={ITEMS}
        value="barbell"
        onChange={onChange}
      />
    </SafeAreaProvider>,
  );

describe('OptionSheet', () => {
  // The field's name used to scroll away with the options; it heads the sheet now.
  it('heads the sheet with the field it picks for, beside the X', async () => {
    await open();
    expect(screen.getByRole('header', { name: 'Equipment' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Close' }).length).toBeGreaterThan(0);
  });

  it('picks an option, and never re-fires for the one already chosen', async () => {
    const onChange = jest.fn();
    await open(onChange);
    await fireEvent.press(screen.getByRole('button', { name: 'Barbell' }));
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Dumbbell' }));
    expect(onChange).toHaveBeenCalledWith('dumbbell');
  });
});
