import { describe, expect, it } from 'vitest';

import type { LoadDetail, SetLog } from '@/db/schema';

import { doneMarks, exerciseDone, isExerciseDone } from './exercise-done';
import { rateSessions, type RatedSession } from './strength';

/** A logged working set: `kg × reps`, its reserve (a number), 'F' for failure, none unrated. */
const set = (
  weightKg: number,
  reps: number,
  effort?: number | 'F',
  load: LoadDetail | null = null,
): SetLog => ({
  id: `s-${weightKg}-${reps}-${Math.random()}`,
  workoutLogId: 'today',
  exerciseId: 'bench',
  setNumber: 1,
  weightKg,
  reps,
  rpe: null,
  rir: typeof effort === 'number' ? effort : null,
  isWarmup: false,
  isFailure: effort === 'F',
  notes: null,
  restBeforeSeconds: null,
  load,
  createdAt: new Date(2026, 11, 3),
  updatedAt: null,
});

let seq = 0;
/** An earlier completed session of the exercise, rated as `ratedSessionsOf` hands it over. */
const past = (...sets: [number, number, (number | 'F')?][]): RatedSession => {
  seq += 1;
  const at = new Date(2026, 10, seq);
  return rateSessions([
    {
      logId: `p${seq}`,
      startedAt: at,
      completedAt: at,
      sets: sets.map(([weightKg, reps, effort]) => ({
        weightKg,
        reps,
        rir: typeof effort === 'number' ? effort : null,
        isFailure: effort === 'F',
        createdAt: at,
      })),
    },
  ])[0];
};

const SESSION = { logId: 'today', startedAt: new Date(2026, 11, 3).getTime() };

const done = (over: Partial<Parameters<typeof exerciseDone>[0]> = {}) =>
  exerciseDone({
    sets: [set(60, 8, 2), set(60, 8, 1), set(60, 7, 'F')],
    planned: 3,
    skipped: new Set(),
    previous: null,
    history: [],
    loadless: false,
    session: SESSION,
    ...over,
  });

describe('isExerciseDone', () => {
  it('shows once every planned set is settled with one logged', () => {
    expect(isExerciseDone({ planned: 3, logged: 3, skipped: 0, skippedWhole: false })).toBe(true);
    expect(isExerciseDone({ planned: 3, logged: 2, skipped: 1, skippedWhole: false })).toBe(true);
    expect(isExerciseDone({ planned: 3, logged: 2, skipped: 0, skippedWhole: false })).toBe(false);
  });

  // Nothing to show: the session moves on as it always has.
  it('never shows for an exercise with nothing logged, or skipped outright', () => {
    expect(isExerciseDone({ planned: 3, logged: 0, skipped: 3, skippedWhole: false })).toBe(false);
    expect(isExerciseDone({ planned: 3, logged: 2, skipped: 0, skippedWhole: true })).toBe(false);
  });

  it('counts an exercise added today (one planned set) as done after it', () => {
    expect(isExerciseDone({ planned: 1, logged: 1, skipped: 0, skippedWhole: false })).toBe(true);
  });
});

describe('doneMarks', () => {
  it('draws the plan in order, skipped rows where they sat, extra sets after', () => {
    expect(doneMarks(4, 3, new Set([1]))).toEqual(['logged', 'skipped', 'logged', 'logged']);
    expect(doneMarks(3, 5, new Set())).toEqual(['logged', 'logged', 'logged', 'extra', 'extra']);
    expect(doneMarks(3, 3, new Set([2]))).toEqual(['logged', 'logged', 'skipped', 'extra']);
  });

  it('leaves the rows not reached open', () => {
    expect(doneMarks(3, 1, new Set())).toEqual(['logged', 'open', 'open']);
  });
});

describe('exerciseDone', () => {
  it('adds up the sets: done vs planned, the top set, the volume and the reps', () => {
    const stats = done({ sets: [set(60, 8, 2), set(62.5, 6, 1), set(62.5, 7, 'F')] });
    expect(stats).toMatchObject({ logged: 3, planned: 3, volumeKg: 60 * 8 + 62.5 * 13, reps: 21 });
    // The heaviest, a tie going to more reps: the summary's top set.
    expect(stats.best).toMatchObject({ weightKg: 62.5, reps: 7 });
  });

  // A pair of dumbbells moves both: the volume is the summary's (`setVolumeKg`).
  it('counts both dumbbells of a pair in the volume', () => {
    const pair: LoadDetail = { kind: 'dumbbell', perHandKg: 20, hands: 2 };
    expect(done({ sets: [set(20, 10, 2, pair)], planned: 1 }).volumeKg).toBe(400);
  });

  it('has nothing to compare with no last time', () => {
    expect(done({ previous: null }).vsLast).toBeNull();
    expect(done({ previous: [] }).vsLast).toBeNull();
  });

  it('compares with "Last training": volume, reps and the estimate between sets that compare', () => {
    const stats = done({
      sets: [set(62.5, 8, 2), set(62.5, 8, 2)],
      planned: 2,
      previous: [set(60, 8, 2), set(60, 8, 2)],
    });
    expect(stats.vsLast?.volumeDeltaKg).toBeCloseTo(40);
    expect(stats.vsLast?.repsDelta).toBe(0);
    expect(stats.vsLast?.e1rmGain).toBeCloseTo(62.5 / 60 - 1);
  });

  // A rated set against an unrated one measures two different things.
  it('reads no estimate change between sets that do not compare', () => {
    const stats = done({ sets: [set(62.5, 8, 2)], planned: 1, previous: [set(60, 8)] });
    expect(stats.vsLast?.e1rmGain).toBeNull();
    expect(stats.vsLast?.volumeDeltaKg).toBeCloseTo(20);
  });

  it('reads body weight in reps, never an estimate', () => {
    const stats = done({
      sets: [set(0, 12, 'F'), set(0, 10, 'F')],
      planned: 2,
      previous: [set(0, 10, 'F'), set(0, 9, 'F')],
      loadless: true,
    });
    expect(stats.volumeKg).toBe(0);
    expect(stats.vsLast).toEqual({ volumeDeltaKg: 0, repsDelta: 3, e1rmGain: null });
  });

  describe('the record', () => {
    it('is the summary’s: nothing in the first two sessions', () => {
      expect(done({ history: [past([50, 8, 'F'])] }).record).toBeNull();
    });

    it('flags something new on the bar after the baseline', () => {
      const stats = done({
        sets: [set(70, 5, 'F')],
        planned: 1,
        history: [past([60, 5, 'F']), past([62.5, 5, 'F'])],
      });
      expect(stats.record).toMatchObject({ weightKg: 70, reps: 5 });
    });

    it('stays null when nothing beat what was done before', () => {
      const stats = done({
        sets: [set(60, 5, 'F')],
        planned: 1,
        history: [past([60, 5, 'F']), past([62.5, 6, 'F'])],
      });
      expect(stats.record).toBeNull();
    });
  });
});
