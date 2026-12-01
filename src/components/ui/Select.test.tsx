import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { Select } from './Select';

// The option list's surface (a Modal driven by gestures) is not under test, only the trigger.
jest.mock('./Sheet', () => ({
  PICKER_STOPS: [],
  Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}));

const ITEMS = [
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
] as const;

describe('Select', () => {
  beforeEach(() => settings.setLocale('en'));

  // Owner's report (2026-12-01): stand-in text inside a control ("—", "Pick
  // the load") was never fully shown; a field's name is its label.
  it('is an empty box until something is chosen, named by its label, its guidance a hint', async () => {
    await renderWithProviders(
      <Select
        label="Equipment"
        items={ITEMS}
        value={undefined}
        onChange={jest.fn()}
        hint="Optional: it decides how a set's weight is entered."
      />,
    );
    const field = screen.getByRole('button', { name: 'Equipment' });
    expect(within(field).queryByText(/\S/)).toBeNull();
    expect(screen.queryByText('—')).toBeNull();
    expect(screen.getByText("Optional: it decides how a set's weight is entered.")).toBeTruthy();
  });

  it('says the choice with its name', async () => {
    await renderWithProviders(
      <Select label="Equipment" items={ITEMS} value="dumbbell" onChange={jest.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Equipment: Dumbbell' })).toBeTruthy();
    expect(screen.getByText('Dumbbell')).toBeTruthy();
  });

  it('takes its spoken name from a section label above it', async () => {
    await renderWithProviders(
      <Select items={ITEMS} value="barbell" onChange={jest.fn()} accessibilityLabel="Kit" />,
    );
    expect(screen.getByRole('button', { name: 'Kit: Barbell' })).toBeTruthy();
  });
});
