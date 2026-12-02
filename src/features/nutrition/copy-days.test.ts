import { describe, expect, it } from 'vitest';

import { addDays } from '@/features/body/weekly';

import {
  copyBounds,
  defaultCopyDays,
  monthGrid,
  monthOf,
  shiftMonth,
  toggleDay,
} from './copy-days';

const TODAY = '2026-12-02';

describe('copy days', () => {
  it('starts on the day after the one copied from', () => {
    expect(defaultCopyDays(TODAY, TODAY)).toEqual(['2026-12-03']);
    expect(defaultCopyDays('2026-11-30', TODAY)).toEqual(['2026-12-01']);
    // Past the last day a copy may land on, nothing is picked for the lifter.
    expect(defaultCopyDays(copyBounds(TODAY).to, TODAY)).toEqual([]);
    // Nor before the first: a day two years back picks nothing the grid could not show.
    expect(defaultCopyDays('2024-12-02', TODAY)).toEqual([]);
    expect(defaultCopyDays(addDays(copyBounds(TODAY).from, -1), TODAY)).toEqual([
      copyBounds(TODAY).from,
    ]);
  });

  it('reaches a year back and a month ahead', () => {
    expect(copyBounds(TODAY)).toEqual({ from: '2025-12-02', to: '2027-01-02' });
  });

  it('steps months across a year', () => {
    expect(monthOf(TODAY)).toBe('2026-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
  });

  it('lays a month out Monday first, padded to whole weeks', () => {
    // December 2026 starts on a Tuesday and ends on a Thursday.
    const grid = monthGrid('2026-12');
    expect(grid).toHaveLength(5);
    expect(grid[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(grid[4]).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      null,
      null,
      null,
    ]);
    expect(grid.flat().filter(Boolean)).toHaveLength(31);
  });

  it('picks and unpicks a day, keeping the picks in order', () => {
    expect(toggleDay(['2026-12-05'], '2026-12-03')).toEqual(['2026-12-03', '2026-12-05']);
    expect(toggleDay(['2026-12-03', '2026-12-05'], '2026-12-03')).toEqual(['2026-12-05']);
  });
});
