import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { renderWithProviders } from '@/test/render';

import { ChipRow } from './ChipRow';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

const items = [
  { value: '60', label: '60 kg' },
  { value: '80', label: '80 kg' },
];

const chip = (name: string) => screen.getByRole('button', { name });
const dimmed = (name: string) =>
  String(chip(name).props.className ?? '')
    .split(' ')
    .includes('opacity-40');

describe('ChipRow', () => {
  it('picks a chip, and never re-fires for the one already chosen', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<ChipRow items={items} value="60" onChange={onChange} />);
    await fireEvent.press(chip('60 kg'));
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.press(chip('80 kg'));
    expect(onChange).toHaveBeenCalledWith('80');
    expect(chip('60 kg').props.accessibilityState).toEqual({ selected: true, disabled: false });
  });

  // A calculator's quick values follow their field: inert while the formula ignores it.
  it('dims its chips, takes no press and says so while disabled', async () => {
    const onChange = jest.fn();
    await renderWithProviders(<ChipRow items={items} value="60" onChange={onChange} disabled />);
    await fireEvent.press(chip('80 kg'));
    expect(onChange).not.toHaveBeenCalled();
    expect(chip('80 kg').props.accessibilityState).toEqual({ selected: false, disabled: true });
    expect(chip('60 kg').props.accessibilityState).toEqual({ selected: true, disabled: true });
    expect(dimmed('80 kg')).toBe(true);
    expect(dimmed('60 kg')).toBe(true);
  });

  it('draws its chips at full strength while enabled', async () => {
    await renderWithProviders(<ChipRow items={items} value={null} onChange={() => {}} />);
    expect(dimmed('80 kg')).toBe(false);
  });

  it('names the strip as a whole when given a label', async () => {
    await renderWithProviders(
      <ChipRow
        items={items}
        value={null}
        onChange={() => {}}
        accessibilityLabel="Quick values for Weight"
      />,
    );
    expect(screen.getByLabelText('Quick values for Weight')).toBeTruthy();
    // The chips keep their own names.
    expect(chip('60 kg')).toBeTruthy();
  });
});
