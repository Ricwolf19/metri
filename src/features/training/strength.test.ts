import { describe, expect, it } from 'vitest';

import type { MuscleIndex } from './muscle-load';
import {
  bestStrength,
  comparable,
  comparableGain,
  epleyFactor,
  fatigueAfter,
  isLoadless,
  loadFor,
  preFatigue,
  priorSharedSets,
  rateSet,
  rateSessions,
  recordEstimate,
  repsToFailure,
  strengthOf,
  trendEstimate,
  type SetReading,
} from './strength';

const AT = new Date(2026, 10, 24, 18);

const reading = (over: Partial<SetReading> = {}): SetReading => ({
  weightKg: 100,
  reps: 5,
  rir: null,
  isFailure: false,
  createdAt: AT,
  ...over,
});

const rated = (over: Partial<SetReading> = {}) => rateSet(reading(over), 0);

describe('rateSet', () => {
  it('reads failure as 0 in reserve, whatever reserve was stored with it', () => {
    expect(rated({ isFailure: true, rir: 2 })).toMatchObject({ rir: 0, logged: true, n: 5 });
  });

  it('reads a stored reserve as is, and 5 or more as the open end "5+"', () => {
    expect(rated({ rir: 2 })).toMatchObject({ rir: 2, logged: true, open: false, n: 7 });
    expect(rated({ rir: 5 })).toMatchObject({ rir: 5, open: true });
    // An older build or an import may have written more: the same "5+".
    expect(rated({ rir: 8 })).toMatchObject({ rir: 5, open: true, n: 10 });
  });

  it('reads a legacy RPE as 10 − RPE where no reserve was stored', () => {
    expect(rated({ rpe: 8 })).toMatchObject({ rir: 2, logged: true, open: false });
    expect(rated({ rpe: 4 })).toMatchObject({ rir: 5, open: true });
  });

  it('reads nothing as if to failure, and says it was not rated', () => {
    expect(rated()).toMatchObject({ rir: 0, logged: false, open: false, n: 5 });
  });

  it('numbers the sets of a session in the order they were logged', () => {
    const [session] = rateSessions([
      {
        logId: 'l1',
        startedAt: AT,
        completedAt: null,
        sets: [reading({ restBeforeSeconds: null }), reading({ restBeforeSeconds: 150 })],
      },
    ]);
    expect(session.sets.map((s) => [s.ordinal, s.restBeforeSeconds])).toEqual([
      [0, null],
      [1, 150],
    ]);
    expect(session).toMatchObject({ startedAt: AT.getTime(), finishedAt: AT.getTime(), prior: 0 });
  });
});

describe('the index', () => {
  it('is Epley on the reps to failure, a single being the weight itself', () => {
    expect(epleyFactor(1)).toBe(1);
    expect(strengthOf(140, 1)).toBe(140);
    expect(strengthOf(100, 7)).toBeCloseTo(123.33, 2);
    expect(loadFor(strengthOf(100, 7), 7)).toBeCloseTo(100, 9);
    expect(repsToFailure(strengthOf(100, 7), 100)).toBeCloseTo(7, 9);
  });

  it('has nothing to say about body-weight kit', () => {
    expect(isLoadless('bodyweight')).toBe(true);
    expect(isLoadless('band')).toBe(true);
    expect(isLoadless('barbell')).toBe(false);
    expect(isLoadless(null)).toBe(false);
  });
});

describe('gates', () => {
  it('claims a max only to 12 reps to failure and 3 in reserve', () => {
    expect(recordEstimate(rated({ reps: 12, isFailure: true }))).not.toBeNull();
    expect(recordEstimate(rated({ reps: 13, isFailure: true }))).toBeNull();
    expect(recordEstimate(rated({ reps: 5, rir: 3 }))).not.toBeNull();
    expect(recordEstimate(rated({ reps: 5, rir: 4 }))).toBeNull();
  });

  it('reads a trend to 20 reps to failure and 4 in reserve', () => {
    expect(trendEstimate(rated({ reps: 16, rir: 4 }))).not.toBeNull();
    expect(trendEstimate(rated({ reps: 17, rir: 4 }))).toBeNull();
    expect(trendEstimate(rated({ reps: 20, isFailure: true }))).not.toBeNull();
    expect(trendEstimate(rated({ reps: 21, isFailure: true }))).toBeNull();
  });

  it('refuses the open end, an empty bar of numbers and body weight', () => {
    for (const gate of [recordEstimate, trendEstimate]) {
      expect(gate(rated({ rir: 5 }))).toBeNull();
      expect(gate(rated({ weightKg: 0, isFailure: true }))).toBeNull();
      expect(gate(rated({ isFailure: true }), true)).toBeNull();
    }
  });

  it('lets an unrated set through: read as if to failure, it can only read low', () => {
    expect(recordEstimate(rated({ reps: 8 }))).toBeCloseTo(100 * (1 + 8 / 30), 9);
  });
});

describe('bestStrength and comparable', () => {
  it('prefers rated sets: once one says how hard it was, the unrated ones are ignored', () => {
    const best = bestStrength([rated({ reps: 10 }), rated({ reps: 5, rir: 1 })], trendEstimate);
    expect(best).toMatchObject({ n: 6, rir: 1, logged: true });
    expect(bestStrength([rated({ reps: 10 })], trendEstimate)).toMatchObject({ logged: false });
    expect(bestStrength([rated({ rir: 5 })], trendEstimate)).toBeNull();
  });

  it('compares only like with like: rated with rated, ±3 reps to failure, ±2 in reserve', () => {
    const base = { n: 8, rir: 2, logged: true };
    expect(comparable(base, { n: 11, rir: 0, logged: true })).toBe(true);
    expect(comparable(base, { n: 12, rir: 2, logged: true })).toBe(false);
    expect(comparable(base, { n: 8, rir: 5, logged: true })).toBe(false);
    expect(comparable(base, { n: 8, rir: 2, logged: false })).toBe(false);
  });

  it('a gain is read only between readings that compare', () => {
    const then = { s: 100, n: 8, rir: 2, logged: true };
    expect(comparableGain({ s: 104, n: 8, rir: 2, logged: true }, then)).toBeCloseTo(0.04, 9);
    expect(comparableGain({ s: 104, n: 3, rir: 0, logged: true }, then)).toBeNull();
    expect(comparableGain(null, then)).toBeNull();
  });
});

describe('fatigue', () => {
  it('costs the next set by the rest between them, scaled by how near failure it went', () => {
    const failure = { rir: 0, logged: true };
    expect(fatigueAfter(failure, 60)).toBeCloseTo(0.06, 9);
    expect(fatigueAfter(failure, 120)).toBeCloseTo(0.04, 9);
    expect(fatigueAfter(failure, 180)).toBeCloseTo(0.03, 9);
    expect(fatigueAfter(failure, 300)).toBeCloseTo(0.015, 9);
    // Flat outside the curve, linear between its points.
    expect(fatigueAfter(failure, 30)).toBeCloseTo(0.06, 9);
    expect(fatigueAfter(failure, 600)).toBeCloseTo(0.015, 9);
    expect(fatigueAfter(failure, 90)).toBeCloseTo(0.05, 9);
    expect(fatigueAfter({ rir: 2, logged: true }, 120)).toBeCloseTo(0.02, 9);
    expect(fatigueAfter({ rir: 4, logged: true }, 120)).toBe(0);
    // An unrated set is taken as two in reserve.
    expect(fatigueAfter({ rir: 0, logged: false }, 120)).toBeCloseTo(0.02, 9);
  });

  it('caps the work already done on the same muscles at 8 %', () => {
    expect(preFatigue(0)).toBe(0);
    expect(preFatigue(2)).toBeCloseTo(0.03, 9);
    expect(preFatigue(20)).toBe(0.08);
  });
});

describe('priorSharedSets', () => {
  const index: MuscleIndex = new Map([
    ['bench', { primary: ['chest'], secondary: ['triceps', 'front_delts'], category: 'chest' }],
    ['incline', { primary: ['upper_chest'], secondary: ['front_delts'], category: 'chest' }],
    ['pushdown', { primary: ['triceps'], secondary: [], category: 'arms' }],
    ['squat', { primary: ['quads', 'glutes'], secondary: ['hamstrings'], category: 'legs' }],
  ]);
  const sets = [
    { exerciseId: 'incline', at: 1 },
    { exerciseId: 'pushdown', at: 2 },
    { exerciseId: 'squat', at: 3 },
    { exerciseId: 'bench', at: 4 },
    // After the bench began: not work done before it.
    { exerciseId: 'incline', at: 5 },
  ];

  it('counts a shared group 1, a secondary head ½, anything else 0 — before the first set only', () => {
    expect(priorSharedSets(sets, 'bench', index)).toBe(1.5);
  });

  it('counts every earlier set while the exercise has none yet', () => {
    expect(priorSharedSets(sets.slice(0, 3), 'bench', index)).toBe(1.5);
    expect(priorSharedSets([], 'bench', index)).toBe(0);
  });
});
