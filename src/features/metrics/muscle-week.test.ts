import { describe, expect, it } from 'vitest';

import {
  muscleBalance,
  muscleFatigue,
  muscleStrength,
  type ExerciseMuscles,
  type LoadedSet,
  type MuscleIndex,
} from '@/features/training/muscle-load';

import { barShare, muscleDetails, setsThisWeek, TARGET_BAND, weekStartMs } from './muscle-week';

const BENCH: ExerciseMuscles = {
  primary: ['chest'],
  secondary: ['triceps', 'front_delts'],
  category: 'chest',
};
const PUSHDOWN: ExerciseMuscles = { primary: ['triceps'], secondary: [], category: 'arms' };
const INDEX: MuscleIndex = new Map([
  ['bench', BENCH],
  ['pushdown', PUSHDOWN],
]);

/** Local wall-clock instants, as the device logs them. */
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

const set = (over: Partial<LoadedSet> = {}): LoadedSet => ({
  exerciseId: 'bench',
  reps: 8,
  weightKg: 100,
  rir: 2,
  isFailure: false,
  at: at(2026, 12, 2),
  ...over,
});

// 2026-11-30 is a Monday; 2026-12-06 the Sunday that ends its week.
describe('weekStartMs', () => {
  it('starts the week at local midnight on Monday', () => {
    expect(weekStartMs('2026-12-02')).toBe(at(2026, 11, 30, 0));
    expect(weekStartMs('2026-11-30')).toBe(at(2026, 11, 30, 0));
  });

  // The week a lifter plans in is Monday-first: Sunday closes it, never opens the next.
  it('keeps Sunday in the week that started on Monday', () => {
    expect(weekStartMs('2026-12-06')).toBe(at(2026, 11, 30, 0));
  });
});

describe('setsThisWeek', () => {
  it('keeps what was logged from Monday midnight on and drops the week before', () => {
    const sunday = set({ at: at(2026, 11, 29, 23) });
    const mondayMidnight = set({ at: at(2026, 11, 30, 0) });
    const today = set({ at: at(2026, 12, 2) });
    expect(setsThisWeek([sunday, mondayMidnight, today], '2026-12-02')).toEqual([
      mondayMidnight,
      today,
    ]);
  });
});

describe("the week's sets per muscle", () => {
  const week = (sets: LoadedSet[]) =>
    new Map(muscleBalance(setsThisWeek(sets, '2026-12-02'), INDEX).map((b) => [b.head, b]));

  // The body map's rule: a primary mover earns a set, a secondary half of one.
  it('counts fractional sets per head', () => {
    const rows = week([set(), set(), set(), set({ exerciseId: 'pushdown' })]);
    expect(rows.get('chest')).toMatchObject({ sets: 3, status: 'low' });
    expect(rows.get('triceps')).toMatchObject({ sets: 2.5, status: 'low' });
    expect(rows.get('front_delts')).toMatchObject({ sets: 1.5, status: 'low' });
    expect(rows.get('quads')).toMatchObject({ sets: 0, status: 'untrained' });
  });

  it('judges each muscle against the 10–20 weekly target', () => {
    expect(week(Array.from({ length: 12 }, () => set())).get('chest')?.status).toBe('optimal');
    expect(week(Array.from({ length: 21 }, () => set())).get('chest')?.status).toBe('high');
  });

  it('leaves last week out of this week', () => {
    const rows = week([set({ at: at(2026, 11, 28) }), set()]);
    expect(rows.get('chest')?.sets).toBe(1);
  });
});

describe('the bar', () => {
  it('fills in proportion and stops at its end', () => {
    expect(barShare(0)).toBe(0);
    expect(barShare(15)).toBe(0.5);
    expect(barShare(30)).toBe(1);
    expect(barShare(45)).toBe(1);
  });

  // The band sits in the middle third, so a bar past it still shows by how much.
  it('frames the target band in the middle third', () => {
    expect(TARGET_BAND.start).toBeCloseTo(1 / 3);
    expect(TARGET_BAND.end).toBeCloseTo(2 / 3);
  });
});

describe('muscleDetails', () => {
  const names = new Map([
    ['bench', 'Bench press'],
    ['pushdown', 'Pushdown'],
  ]);
  const now = at(2026, 12, 2, 18);

  // A secondary mover counts half a set, as the bar counts it: the list sums to the bar.
  it('names the exercises behind the counted sets by their weighted share, most first', () => {
    const counted = [set({ exerciseId: 'pushdown' }), set(), set(), set()];
    const details = muscleDetails({
      balance: muscleBalance(counted, INDEX),
      fatigue: muscleFatigue(counted, INDEX, now),
      strength: muscleStrength(counted, INDEX, now),
      counted,
      index: INDEX,
      names,
    });
    const triceps = details.get('triceps');
    expect(triceps?.exercises).toEqual([
      { id: 'bench', name: 'Bench press', sets: 1.5 },
      { id: 'pushdown', name: 'Pushdown', sets: 1 },
    ]);
    const listed = (triceps?.exercises ?? []).reduce((sum, e) => sum + e.sets, 0);
    expect(listed).toBe(triceps?.balance.sets);
    expect(details.get('chest')?.exercises).toEqual([
      { id: 'bench', name: 'Bench press', sets: 3 },
    ]);
  });

  // Opened from the week's bars, a muscle counts the week but keeps the
  // window's recency: trained last Friday is not "never".
  it("keeps the window's recency for a muscle not trained this week", () => {
    const window = [set({ at: at(2026, 11, 27) })];
    const counted = setsThisWeek(window, '2026-12-02');
    const details = muscleDetails({
      balance: muscleBalance(counted, INDEX),
      fatigue: muscleFatigue(window, INDEX, now),
      strength: muscleStrength(window, INDEX, now),
      counted,
      index: INDEX,
      names,
    });
    const chest = details.get('chest');
    expect(chest?.balance).toMatchObject({ sets: 0, status: 'untrained' });
    expect(chest?.strength.daysSince).toBe(5);
    expect(chest?.exercises).toEqual([]);
  });
});
