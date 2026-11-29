import { describe, expect, it } from 'vitest';

import { BAND_EFFORT } from './effort-mode';
import { BASELINE_SESSIONS, seriesRecords, sessionRecord } from './records';
import { rateSessions, type RatedSession } from './strength';

/** A set as `kg × reps`, with its effort: a number is the reserve, 'F' failure, none unrated. */
type Spec = [number, number, (number | 'F')?];

let seq = 0;
const session = (...sets: Spec[]): RatedSession => {
  seq += 1;
  const at = new Date(2026, 9, 1 + seq);
  return rateSessions([
    {
      logId: `l${String(seq).padStart(3, '0')}`,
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
/** The record `last` sets after `before`, two baseline sessions of `base` first. */
const after = (base: Spec[], before: Spec[][], last: Spec[]) =>
  sessionRecord(
    [session(...base), session(...base), ...before.map((s) => session(...s))],
    session(...last),
    loaded,
  );

describe('sessionRecord', () => {
  it("an exercise's first two sessions are its baseline; the third can record", () => {
    expect(BASELINE_SESSIONS).toBe(2);
    expect(sessionRecord([], session([100, 5, 'F']), loaded)).toBeNull();
    expect(sessionRecord([session([60, 5, 'F'])], session([100, 5, 'F']), loaded)).toBeNull();
    expect(after([[60, 5, 'F']], [], [[100, 5, 'F']])).toMatchObject({ kind: 'e1rm' });
  });

  it('is the heaviest weight strictly: a tie is nothing', () => {
    expect(after([[100, 5, 'F']], [], [[102.5, 1, 'F']])).toMatchObject({
      kind: 'weight',
      weightKg: 102.5,
      reps: 1,
    });
    expect(after([[100, 5, 'F']], [], [[100, 5, 'F']])).toBeNull();
  });

  it('a better effort rating alone is never a record', () => {
    // The same 100 × 8 to failure, then with two left: nothing new on the bar.
    expect(after([[100, 8, 'F']], [], [[100, 8, 2]])).toBeNull();
  });

  it('more reps at a weight records, unless the reserve-adjusted reps at it fell', () => {
    expect(after([[40, 12, 'F']], [], [[40, 13, 'F']])).toMatchObject({
      kind: 'reps',
      weightKg: 40,
      reps: 13,
    });
    // 80 × 9 to failure after 80 × 8 with 3 left is less, not more: RIR is the base.
    expect(after([[80, 8, 3]], [], [[80, 9, 'F']])).toBeNull();
  });

  it('a new, lighter weight records only as the strongest set ever, by estimate', () => {
    expect(after([[100, 5, 'F']], [], [[97.5, 8, 'F']])).toMatchObject({
      kind: 'e1rm',
      weightKg: 97.5,
      e1rmKg: expect.closeTo(97.5 * (1 + 8 / 30), 6),
    });
    // 85 × 8 with 3–4 left was never done, but it is not the strongest set ever either.
    expect(after([[100, 5, 'F']], [], [[85, 8, 3]])).toBeNull();
  });

  it('is the strongest set ever only against every earlier reading, the unclaimable ones too', () => {
    // 60 × 10 with 3 left (13 to failure) claims no max, yet it reads stronger than
    // 60 × 11 with 1 left (12): the newer set is no best estimated max, and no reps record.
    expect(after([[60, 10, 3]], [], [[60, 11, 1]])).toBeNull();
    // With nothing earlier to read at all (25-rep sets), a claimable max stands.
    expect(after([[40, 25, 'F']], [], [[50, 10, 'F']])).toMatchObject({ kind: 'e1rm' });
  });

  it('a heavier single is the weight, not the best estimated max', () => {
    expect(after([[100, 5, 'F']], [], [[102.5, 1, 'F']])?.kind).toBe('weight');
  });

  it('a heavier set 4 from failure is the weight: too far out to claim a max', () => {
    expect(after([[100, 5, 'F']], [], [[102.5, 3, 4]])).toMatchObject({ kind: 'weight' });
  });

  it('picks one set per session: the best estimated max, else the heaviest, else the most reps', () => {
    // 105 × 2 is the heaviest; 100 × 7 the strongest by estimate: the estimate wins.
    expect(
      after(
        [[100, 5, 'F']],
        [],
        [
          [105, 2, 'F'],
          [100, 7, 'F'],
        ],
      ),
    ).toMatchObject({ kind: 'e1rm', weightKg: 100, reps: 7 });
    // No estimate in play (body-weight reps aside, all past 12): the heaviest of the weight records.
    expect(
      after(
        [[40, 15, 'F']],
        [],
        [
          [42.5, 15, 'F'],
          [45, 14, 'F'],
        ],
      ),
    ).toMatchObject({ kind: 'weight', weightKg: 45 });
  });

  it('reads simple-mode bands at the low end of their range', () => {
    const hard = BAND_EFFORT.hard.rir ?? undefined;
    const easy = BAND_EFFORT.easy.rir ?? undefined;
    // "Hard" (1–2 left) is stored and read as 1: 60 × 13 hard is 14 to failure, more than 12.
    expect(after([[60, 12, 'F']], [], [[60, 13, hard]])).toMatchObject({ kind: 'reps' });
    // …and read as 1, never 2: 60 × 11 hard (12) does not beat 60 × 10 with 3 left (13).
    expect(after([[60, 10, 3]], [], [[60, 11, hard]])).toBeNull();
    // "Easy" is the open end: the same set rated easy is nothing new.
    expect(after([[60, 11, 'F']], [], [[60, 11, easy]])).toBeNull();
  });

  it('an unrated set cannot beat a rated capacity at the same weight', () => {
    // 80 × 9 unrated reads as 9 to failure; 80 × 8 with 3 left could have done 11.
    expect(after([[80, 8, 3]], [], [[80, 9]])).toBeNull();
  });

  it('body weight records reps (and added load), never an estimate', () => {
    const pullups = (...reps: number[]) => reps.map((r) => session([0, r, 'F']));
    const [a, b, c] = pullups(10, 10, 11);
    expect(sessionRecord([a, b], c, { loadless: true })).toMatchObject({ kind: 'reps', reps: 11 });
    const [d, e] = pullups(10, 10);
    expect(sessionRecord([d, e], session([10, 6, 'F']), { loadless: true })).toMatchObject({
      kind: 'weight',
      weightKg: 10,
      e1rmKg: null,
    });
  });
});

describe('seriesRecords', () => {
  it('is sessionRecord of each session against the ones before it', () => {
    const sessions = [
      session([100, 5, 'F']),
      session([100, 5, 'F']),
      session([102.5, 3, 'F']),
      session([102.5, 3, 'F']),
      session([97.5, 8, 'F']),
      // The same set rated: nothing new.
      session([97.5, 8, 2]),
      session([105, 1, 'F']),
    ];
    const series = seriesRecords(sessions, loaded);
    expect(series).toEqual(sessions.map((s, i) => sessionRecord(sessions.slice(0, i), s, loaded)));
    expect(series.map((r) => r?.kind ?? null)).toEqual([
      null,
      null,
      'weight',
      null,
      'e1rm',
      null,
      'weight',
    ]);
  });
});
