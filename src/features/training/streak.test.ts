import { describe, expect, it } from 'vitest';

import { streakFromEntries } from './streak';

// 2026-09-16 is a Wednesday (expo weekday 4).
const TODAY = '2026-09-16';
const MON_WED_FRI = [2, 4, 6];

const entries = (pairs: [string, 'trained' | 'rest' | 'skipped' | 'active'][]) => new Map(pairs);

describe('streakFromEntries', () => {
  it.each([
    ['empty history', entries([]), null, 0],
    [
      'consecutive trained days count',
      entries([
        ['2026-09-15', 'trained'],
        ['2026-09-14', 'trained'],
      ]),
      null,
      2,
    ],
    [
      'without a schedule an unlogged day breaks',
      entries([
        ['2026-09-15', 'trained'],
        // 09-13 unlogged
        ['2026-09-12', 'trained'],
      ]),
      null,
      1,
    ],
    [
      'another activity is neutral, like rest: it neither counts nor breaks',
      entries([
        ['2026-09-15', 'trained'],
        ['2026-09-14', 'active'],
        ['2026-09-13', 'trained'],
      ]),
      null,
      2,
    ],
    [
      'with a schedule, unlogged NON-planned days are neutral',
      entries([
        ['2026-09-14', 'trained'], // Mon (planned)
        // 09-13 Sun, 09-12 Sat — not planned, unlogged → neutral
        ['2026-09-11', 'trained'], // Fri (planned)
      ]),
      MON_WED_FRI,
      2,
    ],
    [
      'with a schedule, an unlogged PLANNED day still breaks',
      entries([
        ['2026-09-15', 'trained'],
        // 09-14 Mon planned, unlogged → break
        ['2026-09-11', 'trained'],
      ]),
      MON_WED_FRI,
      1,
    ],
    [
      'a skipped day always breaks',
      entries([
        ['2026-09-15', 'trained'],
        ['2026-09-14', 'skipped'],
        ['2026-09-11', 'trained'],
      ]),
      MON_WED_FRI,
      1,
    ],
    [
      'rest days are neutral',
      entries([
        ['2026-09-15', 'rest'],
        ['2026-09-14', 'trained'],
      ]),
      null,
      1,
    ],
  ] as const)('%s', (_name, byDate, planned, expected) => {
    expect(streakFromEntries(byDate as Map<string, never>, planned as never, TODAY)).toBe(expected);
  });

  it('today may be blank without breaking the carry', () => {
    const byDate = entries([['2026-09-15', 'trained']]);
    expect(streakFromEntries(byDate as Map<string, never>, null, TODAY)).toBe(1);
  });
});
