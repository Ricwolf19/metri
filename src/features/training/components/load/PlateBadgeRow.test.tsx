import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { plateOptions } from '../../plate-math';
import { PLATE_BADGE_WIDTH, PlateBadgeRow } from './PlateBadgeRow';

const KG = plateOptions('kg');

const setup = async (loaded: [number, number][] = []) => {
  const onAdd = jest.fn<(plate: number) => void>();
  const onRemove = jest.fn<(plate: number) => void>();
  const view = await renderWithProviders(
    <PlateBadgeRow
      options={KG}
      counts={new Map(loaded)}
      unit="kg"
      onAdd={onAdd}
      onRemove={onRemove}
    />,
  );
  return { onAdd, onRemove, ...view };
};

const widthOf = (plate: number) =>
  (
    (StyleSheet.flatten(screen.getByTestId(`plate-badge-${plate}`).props.style as never) ??
      {}) as Record<string, unknown>
  ).width;

describe('PlateBadgeRow', () => {
  beforeEach(() => settings.setLocale('en'));

  // Owner's call (2026-12-01): the + beside a loaded badge was redundant, and
  // a badge growing −/+ as it loaded pushed the rest of the row along.
  it('keeps every badge one size, loaded or not, with a − only where a plate is on', async () => {
    await setup([
      [20, 2],
      [1.25, 1],
    ]);
    for (const plate of KG) expect(widthOf(plate)).toBe(PLATE_BADGE_WIDTH);
    // One way to add per badge — the number — and no + anywhere.
    expect(screen.getAllByRole('button', { name: /^Add one/ })).toHaveLength(KG.length);
    expect(screen.getAllByRole('button', { name: /^Remove one/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Remove one 20 kg plate' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove one 1.25 kg plate' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Remove one 25 kg plate' })).toBeNull();
    // The count on the number, the unit left to the section label.
    expect(screen.getByText('20 ×2')).toBeTruthy();
    expect(screen.getByText('1.25')).toBeTruthy();
    expect(screen.queryByText(/kg/)).toBeNull();
  });

  it('adds through the number and takes one off through the −', async () => {
    const { onAdd, onRemove } = await setup([[20, 2]]);
    await fireEvent.press(screen.getByRole('button', { name: 'Add one 20 kg plate' }));
    expect(onAdd).toHaveBeenCalledWith(20);
    await fireEvent.press(screen.getByRole('button', { name: 'Add one 25 kg plate' }));
    expect(onAdd).toHaveBeenLastCalledWith(25);
    await fireEvent.press(screen.getByRole('button', { name: 'Remove one 20 kg plate' }));
    expect(onRemove).toHaveBeenCalledWith(20);
  });

  it('says how many are on to a screen reader, and keeps the − a 44 dp target', async () => {
    await setup([[20, 2]]);
    expect(
      screen.getByRole('button', { name: 'Add one 20 kg plate', value: { text: '2 loaded' } }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Add one 25 kg plate' }).props.accessibilityValue?.text,
    ).toBeUndefined();
    // A 24.5 dp disc (`h-7`, rem 14) and its slop: 44.5 dp either way.
    const minus = screen.getByRole('button', { name: 'Remove one 20 kg plate' });
    expect(String(minus.props.className)).toContain('h-7 w-7');
    expect(24.5 + 2 * Number(minus.props.hitSlop)).toBeGreaterThanOrEqual(44);
  });
});
