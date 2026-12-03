import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { cleanup, fireEvent, screen } from '@testing-library/react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { SplitPreviewSheet } from './SplitPreviewSheet';

// The sheet's surface (a Modal driven by gestures) is not under test, only what it holds.
jest.mock('@/components/ui/Sheet', () => ({
  PICKER_STOPS: [],
  Sheet: ({ visible, children }: { visible: boolean; children: React.ReactNode }) =>
    visible ? children : null,
}));
// The split's rows come from SQLite; an empty split is enough to read the sheet's head.
jest.mock('../session.repo', () => ({ splitPreview: () => [] }));

const split = {
  day: { id: 'b', routineId: 'r', name: 'Upper A', orderIndex: 1, weekday: 3, startMinute: null },
  weekNumber: 1,
  title: 'Upper A',
  subtitle: 'Tue',
};

describe('SplitPreviewSheet', () => {
  beforeEach(() => settings.setLocale('en'));
  afterEach(async () => {
    await cleanup();
  });

  // Owner's request, 2026-12-03: train another day first when the machines are busy.
  it('offers to train the split today instead, and says the one up next stays next', async () => {
    const onStart = jest.fn();
    await renderWithProviders(
      <SplitPreviewSheet split={split} swap={{ next: 'Lower A', onStart }} onClose={() => {}} />,
    );
    expect(
      screen.getByText(
        'Up next is Lower A. Train this one today instead, and Lower A stays up next.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Train Upper A instead of Lower A' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('holds the swap while a session is open', async () => {
    const onStart = jest.fn();
    await renderWithProviders(
      <SplitPreviewSheet
        split={split}
        swap={{ next: 'Lower A', disabled: true, onStart }}
        onClose={() => {}}
      />,
    );
    const start = screen.getByRole('button', { name: 'Train Upper A instead of Lower A' });
    expect(start.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(start);
    expect(onStart).not.toHaveBeenCalled();
  });

  it('only reads a split it cannot swap in (the one up next, one done, Home)', async () => {
    await renderWithProviders(<SplitPreviewSheet split={split} onClose={() => {}} />);
    expect(screen.getByText('This week’s prescription.')).toBeTruthy();
    expect(screen.queryByText('Start')).toBeNull();
  });
});
