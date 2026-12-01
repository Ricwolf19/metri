import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { SessionControlBar, type FocusedRow, type RowControls } from './SessionControlBar';

jest.mock('@/lib/haptics', () => ({ haptic: jest.fn() }));

const LIVE: FocusedRow = { setNumber: 3, editing: false, effort: null, wantsEffort: true };

const mount = async (row: FocusedRow = LIVE) => {
  const controls: RowControls = { bump: jest.fn(), pickEffort: jest.fn() };
  await renderWithProviders(
    <SessionControlBar row={row} controlsRef={{ current: controls }} unit="kg" effortMode="rir" />,
  );
  return controls;
};

describe('SessionControlBar', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
    settings.setWeightStep(2.5);
    settings.setRepsStep(1);
  });

  // The row in the card names its set; the bar repeating it cost a line.
  it('carries no caption over its row', async () => {
    await mount();
    expect(screen.queryByText(/Set 3/)).toBeNull();
    await mount({ ...LIVE, setNumber: 2, editing: true });
    expect(screen.queryByText(/editing/)).toBeNull();
  });

  // Away from the fields it drives, each pair names its own number.
  it('says what each pair changes under its step', async () => {
    await mount();
    expect(screen.getByText('kg')).toBeTruthy();
    expect(screen.getByText('reps')).toBeTruthy();
  });

  it('hands every press to the focused row’s handlers', async () => {
    const controls = await mount();
    await fireEvent.press(screen.getByRole('button', { name: 'Weight (kg) +2.5' }));
    expect(controls.bump).toHaveBeenLastCalledWith('weight', 2.5);
    await fireEvent.press(screen.getByRole('button', { name: 'Reps −1' }));
    expect(controls.bump).toHaveBeenLastCalledWith('reps', -1);
    await fireEvent.press(screen.getByRole('button', { name: 'Effort: not set' }));
    expect(controls.pickEffort).toHaveBeenCalledTimes(1);
  });

  it('changes a step from a hold on its ±, and remembers it', async () => {
    const controls = await mount();
    await fireEvent(screen.getByRole('button', { name: 'Weight (kg) +2.5' }), 'longPress');
    await fireEvent.press(screen.getByRole('button', { name: 'Step of 5' }));
    expect(settings.getWeightStep()).toBe(5);
    await fireEvent.press(screen.getByRole('button', { name: 'Weight (kg) +5' }));
    expect(controls.bump).toHaveBeenLastCalledWith('weight', 5);
  });
});
