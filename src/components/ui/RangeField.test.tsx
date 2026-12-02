import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { RangeField } from './RangeField';

// The gesture handler's native module is not registered under Jest: its own
// mock stands in (as in Sheet.test).
jest.mock('react-native-gesture-handler/lib/commonjs/RNGestureHandlerModule', () =>
  jest.requireActual('react-native-gesture-handler/lib/commonjs/mocks/mocks'),
);

/** A field the way a calculator holds one: the value lives in the parent. */
const Weight = ({
  initial = 80,
  onChange,
  disabled,
}: {
  initial?: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}) => {
  const [value, setValue] = useState(initial);
  return (
    <RangeField
      label="Weight"
      unit="kg"
      min={25}
      max={350}
      step={0.5}
      value={value}
      disabled={disabled}
      onChange={(next) => {
        onChange?.(next);
        setValue(next);
      }}
    />
  );
};

const field = () => screen.getByLabelText('Weight (kg)');
const slider = () => screen.getByRole('adjustable');

describe('RangeField', () => {
  beforeEach(() => settings.setLocale('en'));
  afterEach(() => settings.setNumberFormat('system'));

  // The row over the field is for the eye: the field and the slider carry both to a reader.
  const seen = { includeHiddenElements: true };

  it('shows the label, and the value with its unit beside it', async () => {
    await renderWithProviders(<Weight initial={80.5} />);
    expect(screen.getByText('Weight', seen)).toBeTruthy();
    expect(screen.getByText('80.5 kg', seen)).toBeTruthy();
  });

  it("writes the value in the lifter's number style, the field with its decimal separator", async () => {
    settings.setNumberFormat('point-comma');
    await renderWithProviders(<Weight initial={1234.5} />);
    expect(screen.getByText('1.234,5 kg', seen)).toBeTruthy();
    expect(field().props.value).toBe('1234,5');
  });

  it('steps by its step from the value, and stops at the ends', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight initial={349.5} onChange={onChange} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Decrease Weight' }));
    expect(onChange).toHaveBeenLastCalledWith(349);
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    expect(onChange).toHaveBeenLastCalledWith(350);
    expect(
      screen.getByRole('button', { name: 'Increase Weight' }).props.accessibilityState.disabled,
    ).toBe(true);
  });

  // The ends read the value alone: at the top, a lower number typed could not step up.
  it('steps from a number being typed, even one typed away from an end', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight initial={350} onChange={onChange} />);
    const increase = () => screen.getByRole('button', { name: 'Increase Weight' });
    expect(increase().props.accessibilityState.disabled).toBe(true);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), '100');
    expect(increase().props.accessibilityState.disabled).toBe(false);
    await fireEvent.press(increase());
    expect(onChange).toHaveBeenLastCalledWith(100.5);
  });

  it('keeps a typed number as a draft, then clamps it to the range on blur', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight onChange={onChange} />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), '9999');
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent(field(), 'blur');
    expect(onChange).toHaveBeenLastCalledWith(350);
  });

  it('reads a typed decimal comma', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight onChange={onChange} />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), '82,25');
    await fireEvent(field(), 'blur');
    expect(onChange).toHaveBeenLastCalledWith(82.25);
  });

  it('keeps the value when nothing readable was typed', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight onChange={onChange} />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), '');
    await fireEvent(field(), 'blur');
    expect(onChange).not.toHaveBeenCalled();
    expect(field().props.value).toBe('80');
  });

  // A measured field turns what it reports back to kg or cm: an unchanged 154.32 lb reported
  // on blur rewrote the 70 kg it was read from as 69.9999 kg.
  it('reports nothing when the field is left as it was', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight initial={80.25} onChange={onChange} />);
    await fireEvent(field(), 'focus');
    await fireEvent(field(), 'blur');
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), '80.250');
    await fireEvent(field(), 'blur');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is one adjustable slider to a screen reader: its name, the value with its unit, a swipe a step', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight onChange={onChange} />);
    expect(slider().props.accessibilityLabel).toBe('Weight');
    expect(slider().props.accessibilityValue).toEqual({ text: '80 kg' });
    await fireEvent(slider(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(onChange).toHaveBeenLastCalledWith(80.5);
    expect(slider().props.accessibilityValue).toEqual({ text: '80.5 kg' });
    await fireEvent(slider(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(onChange).toHaveBeenLastCalledWith(80);
  });

  it('draws a value that is not a number without looping', async () => {
    await renderWithProviders(
      <RangeField label="Weight" unit="kg" min={25} max={350} value={NaN} onChange={() => {}} />,
    );
    expect(slider().props.accessibilityLabel).toBe('Weight');
  });

  it('moves nothing while disabled', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<Weight onChange={onChange} disabled />);
    await fireEvent(slider(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Weight' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(field().props.editable).toBe(false);
  });
});
