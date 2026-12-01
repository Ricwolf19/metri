import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen, within } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { TagPicker } from './TagPicker';

// The check list's surface (a Modal driven by gestures) is not under test, only the trigger.
jest.mock('./Sheet', () => ({
  PICKER_STOPS: [],
  Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}));

const SECTIONS = [
  {
    title: 'Muscles',
    items: [
      { value: 'chest', label: 'Chest' },
      { value: 'triceps', label: 'Triceps' },
      { value: 'lats', label: 'Lats' },
    ],
  },
];

const picker = (value: string[]) =>
  renderWithProviders(
    <TagPicker
      label="Muscles"
      sections={SECTIONS}
      value={value}
      onChange={jest.fn()}
      hint="Pick at least one muscle"
      doneLabel="Done"
    />,
  );

describe('TagPicker', () => {
  beforeEach(() => settings.setLocale('en'));

  // Owner's report (2026-12-01): "Pick at least one muscle" sat inside the
  // empty box as a placeholder; it is guidance, so it is the field's hint.
  it('is an empty box with nothing picked, what it needs written under it', async () => {
    await picker([]);
    const field = screen.getByRole('button', { name: 'Muscles' });
    expect(within(field).queryByText(/\S/)).toBeNull();
    expect(screen.getByText('Pick at least one muscle')).toBeTruthy();
  });

  it('shows the picks as chips and says them with its name', async () => {
    await picker(['chest', 'triceps']);
    const field = screen.getByRole('button', { name: 'Muscles: Chest, Triceps' });
    expect(within(field).getByText('Chest')).toBeTruthy();
    expect(within(field).getByText('Triceps')).toBeTruthy();
  });
});
