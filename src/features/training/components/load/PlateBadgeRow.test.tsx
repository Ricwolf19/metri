import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { settings } from '@/lib/storage';
import { renderWithProviders } from '@/test/render';

import { plateOptions } from '../../plate-math';
import { MINUS_HIT_SLOP, PlateBadgeRow } from './PlateBadgeRow';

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

const classOf = (el: { props: { className?: unknown } }) => String(el.props.className);

describe('PlateBadgeRow', () => {
  beforeEach(() => {
    settings.setLocale('en');
    settings.setNumberFormat('system');
  });

  // Owner's report (2026-12-01): a fixed 100 dp badge, with a slot kept for its −,
  // was "too big compared to the number size".
  it('sizes each plate to its number, never to a fixed width', async () => {
    await setup();
    for (const plate of KG) {
      const badge = screen.getByTestId(`plate-badge-${plate}`);
      expect(StyleSheet.flatten(badge.props.style as never)).toBeFalsy();
      const add = within(badge).getByRole('button', { name: `Add one ${plate} kg plate` });
      // Hugs the number, 44 dp at least either way (rem 14: `h-11` / `min-w-11`).
      expect(classOf(add)).toContain('h-11 min-w-11');
      expect(classOf(add)).not.toMatch(/(^|\s)w-\d/);
    }
  });

  it('counts a loaded plate in a bubble on its corner and offers a − under it', async () => {
    await setup([
      [20, 2],
      [1.25, 1],
    ]);
    // One way to add per plate — the number — and no + anywhere.
    expect(screen.getAllByRole('button', { name: /^Add one/ })).toHaveLength(KG.length);
    expect(screen.getAllByRole('button', { name: /^Remove one/ })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Remove one 25 kg plate' })).toBeNull();
    // The number stays the number; the count is the bubble's, even for one plate
    // (state is never the fill alone). A screen reader hears it as the add's value.
    const bubble = { includeHiddenElements: true };
    const twenty = screen.getByTestId('plate-badge-20');
    expect(within(twenty).getByText('20')).toBeTruthy();
    expect(within(twenty).getByText('2', bubble)).toBeTruthy();
    expect(within(twenty).queryByText('2')).toBeNull();
    expect(within(screen.getByTestId('plate-badge-1.25')).getByText('1', bubble)).toBeTruthy();
    expect(within(screen.getByTestId('plate-badge-25')).queryByText('1', bubble)).toBeNull();
    // The unit is the section label's.
    expect(screen.queryByText(/kg/)).toBeNull();
  });

  // The −'s place is kept under every plate, and the bubble floats: the first
  // plate on moved nothing the thumb was about to tap.
  it('keeps every plate the same size loaded or not', async () => {
    const { rerender } = await setup();
    const before = classOf(screen.getByRole('button', { name: 'Add one 20 kg plate' }));
    await rerender(
      <PlateBadgeRow
        options={KG}
        counts={new Map([[20, 1]])}
        unit="kg"
        onAdd={jest.fn()}
        onRemove={jest.fn()}
      />,
    );
    const after = classOf(screen.getByRole('button', { name: 'Add one 20 kg plate' }));
    const size = (c: string) => c.match(/\b(h|min-w|px)-\S+/g);
    expect(size(after)).toEqual(size(before));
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
    // A 28 dp disc (`h-8`, rem 14) and its slop: 44 dp either way.
    const minus = screen.getByRole('button', { name: 'Remove one 20 kg plate' });
    expect(classOf(minus)).toContain('h-8 w-8');
    expect(minus.props.hitSlop).toBe(MINUS_HIT_SLOP);
    expect(28 + 2 * MINUS_HIT_SLOP).toBeGreaterThanOrEqual(44);
  });

  it('writes a plate in the lifter’s decimal style', async () => {
    settings.setNumberFormat('point-comma');
    await setup();
    expect(screen.getByText('1,25')).toBeTruthy();
  });
});
