import { describe, expect, it } from 'vitest';

import { median, progressOf } from './progress';
import { rateSessions, type RatedSession } from './strength';

const DAY = 86_400_000;
const TODAY = new Date(2026, 10, 24, 18).getTime();

/** A set as `kg × reps`, with its effort: a number is the reserve, 'F' failure, none unrated. */
type Spec = [number, number, (number | 'F')?];

const session = (daysAgo: number, ...sets: Spec[]): RatedSession => {
  const at = new Date(TODAY - daysAgo * DAY);
  return rateSessions([
    {
      logId: `d${daysAgo}`,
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

const loaded = { loadless: false };

describe('median', () => {
  it('takes the middle value, or the mean of the two middles', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

describe('progressOf', () => {
  it('reads today against the MEDIAN of the comparable sessions, not the best or the last', () => {
    const before = [session(35, [100, 5, 2]), session(28, [95, 5, 2]), session(7, [110, 5, 2])];
    const progress = progressOf(before, session(0, [105, 5, 2]), loaded);
    // The median of 100, 95 and 110 is 100: +5 % — against the best or the last, a drop.
    expect(progress?.gain).toBeCloseTo(0.05, 9);
    expect(progress?.sessions).toBe(3);
  });

  it('needs three comparable sessions, the oldest at least three weeks back', () => {
    const today = session(0, [110, 5, 2]);
    expect(
      progressOf([session(28, [100, 5, 2]), session(14, [100, 5, 2])], today, loaded),
    ).toBeNull();
    // Three, but all within the last two weeks: the learning weeks are not strength.
    expect(
      progressOf(
        [session(14, [100, 5, 2]), session(10, [100, 5, 2]), session(7, [100, 5, 2])],
        today,
        loaded,
      ),
    ).toBeNull();
    // Older than 8 weeks does not count.
    expect(
      progressOf(
        [session(70, [100, 5, 2]), session(14, [100, 5, 2]), session(7, [100, 5, 2])],
        today,
        loaded,
      ),
    ).toBeNull();
  });

  it('calls nothing under 3 % progress', () => {
    const before = [session(35, [100, 5, 2]), session(28, [100, 5, 2]), session(21, [100, 5, 2])];
    expect(progressOf(before, session(0, [102.9, 5, 2]), loaded)).toBeNull();
    expect(progressOf(before, session(0, [103.1, 5, 2]), loaded)?.gain).toBeCloseTo(0.031, 9);
    expect(progressOf(before, session(0, [90, 5, 2]), loaded)).toBeNull();
  });

  it('compares like with like: ±3 reps to failure, ±2 in reserve, rated with rated', () => {
    const today = session(0, [110, 5, 2]);
    // Sets of 12: another rep range, never compared with 5s.
    const twelves = [session(35, [80, 12, 0]), session(28, [80, 12, 0]), session(21, [80, 12, 0])];
    expect(progressOf(twelves, today, loaded)).toBeNull();
    // The same weights unrated: never compared with rated sets.
    const unrated = [session(35, [100, 5]), session(28, [100, 5]), session(21, [100, 5])];
    expect(progressOf(unrated, today, loaded)).toBeNull();
  });

  it('a test week to failure does not "progress" against weeks with 3–4 in reserve', () => {
    const before = [session(35, [90, 6, 4]), session(28, [92.5, 6, 3]), session(21, [95, 6, 3])];
    // 4 in reserve against failure is a rating gap of 4, past the ±2 that compares.
    expect(progressOf(before, session(0, [100, 6, 'F']), loaded)).toBeNull();
  });

  it('has nothing to say about body weight', () => {
    const before = [session(35, [10, 8, 2]), session(28, [10, 8, 2]), session(21, [10, 8, 2])];
    expect(progressOf(before, session(0, [20, 8, 2]), { loadless: true })).toBeNull();
  });
});
