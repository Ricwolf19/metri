import { describe, expect, it } from 'vitest';

import type { LoadDetail } from '@/db/schema';

import {
  activeExercises,
  bestSetOf,
  buildExerciseSeries,
  mostImproved,
  prEvents,
  weeklyTops,
} from './exercise-trend';
import { fromKgHalf } from './progression';
import { rateSessions, type RatedSession } from './strength';

const DAY = 86_400_000;
const NOW = new Date(2026, 9, 12).getTime();

/** A set as `[kg, reps, rir?, load?]`: no rir = unrated (`null`), -1 = to failure. */
type SetSpec = [number, number, (number | null)?, LoadDetail?];

const session = (logId: string, daysAgo: number, sets: SetSpec[]): RatedSession => {
  const at = new Date(NOW - daysAgo * DAY);
  const [rated] = rateSessions([
    {
      logId,
      startedAt: at,
      completedAt: new Date(at.getTime() + 3_600_000),
      sets: sets.map(([weightKg, reps, rir, load]) => ({
        weightKg,
        reps,
        rir: rir == null || rir < 0 ? null : rir,
        isFailure: rir === -1,
        load: load ?? null,
        createdAt: at,
      })),
    },
  ]);
  return rated;
};

const FAIL = -1;
const series = (sessions: RatedSession[]) => buildExerciseSeries(sessions, { loadless: false });

describe('buildExerciseSeries', () => {
  it('folds sessions oldest → newest into top, e1RM, volume and the baseline', () => {
    const points = series([
      session('b', 1, [
        [82.5, 5, 2],
        [82.5, 5, 2],
      ]),
      session('a', 8, [
        [80, 6],
        [80, 6],
      ]),
    ]);
    expect(points.map((p) => p.logId)).toEqual(['a', 'b']);
    expect(points[0]).toMatchObject({ topKg: 80, volumeKg: 960, baseline: true, record: null });
    // The e1RM counts the reps in reserve: 5 with 2 left reads like a 7-rep max.
    expect(points[1].e1rmKg).toBeCloseTo(82.5 * (1 + 7 / 30), 5);
    expect(points[1].baseline).toBe(true);
  });

  it('refuses an e1RM for high-rep sets but still keeps their top and volume', () => {
    const [p] = series([
      session('a', 1, [
        [40, 15],
        [40, 15],
      ]),
    ]);
    expect(p.e1rmKg).toBeNull();
    expect(p.topKg).toBe(40);
    expect(p.volumeKg).toBe(1200);
  });

  it('counts two dumbbells in the volume while the top stays per hand', () => {
    const load = { kind: 'dumbbell' as const, perHandKg: 30, hands: 2 as const };
    const [p] = series([session('a', 1, [[30, 10, null, load]])]);
    expect(p.volumeKg).toBe(600);
    expect(p.topKg).toBe(30);
  });

  // Rounded to whole kg here, a lb gym's 100 lb × 20 (907.18 kg) came back as
  // 907 kg, "1999.5 lb" on the card: the volume stays unrounded and the card
  // rounds once, in the unit it shows.
  it('keeps the volume unrounded, so a lb gym reads its own numbers back', () => {
    const lb100 = 100 / 2.2046226218;
    const [p] = series([session('a', 1, [[lb100, 20]])]);
    expect(p.volumeKg).toBeCloseTo(lb100 * 20, 9);
    expect(fromKgHalf(p.volumeKg, 'lb')).toBe(2000);
    // A kg gym keeps its half kilos: 22.5 × 7 is 157.5, never 158.
    expect(series([session('b', 1, [[22.5, 7]])])[0].volumeKg).toBe(157.5);
  });

  it("stars a session only past the baseline, with the records' own rule", () => {
    const points = series([
      session('a', 13, [[100, 5, FAIL]]),
      session('b', 10, [[100, 5, FAIL]]),
      // Heavier than ever: a record from the third session on.
      session('c', 7, [[102.5, 3, FAIL]]),
      // A tie is never a record.
      session('d', 4, [[102.5, 3, FAIL]]),
      // A new, lighter weight records only as the strongest set ever.
      session('e', 1, [[97.5, 8, FAIL]]),
    ]);
    expect(prEvents(points).map((p) => [p.logId, p.record?.kind])).toEqual([
      ['c', 'weight'],
      ['e', 'e1rm'],
    ]);
  });

  it('a body-weight exercise has no e1RM, yet its reps still record', () => {
    const points = buildExerciseSeries(
      [
        session('a', 9, [[0, 8, FAIL]]),
        session('b', 6, [[0, 9, FAIL]]),
        session('c', 3, [[0, 10, FAIL]]),
      ],
      { loadless: true },
    );
    expect(points.map((p) => p.e1rmKg)).toEqual([null, null, null]);
    expect(points[2].record).toMatchObject({ kind: 'reps', weightKg: 0, reps: 10 });
  });
});

describe('bestSetOf', () => {
  it('takes the heaviest set and, at equal weight, the one with more reps', () => {
    const points = series([
      session('a', 3, [
        [100, 5],
        [100, 8],
      ]),
      session('b', 1, [[95, 10]]),
    ]);
    expect(bestSetOf(points)).toMatchObject({ weightKg: 100, reps: 8 });
    expect(bestSetOf([])).toBeNull();
  });
});

/** One session a week up to now, each one set of `kg × 8` to failure (null = a 25-rep set, no estimate). */
const weekly = (...weights: (number | null)[]): RatedSession[] =>
  weights.map((kg, i) =>
    session(`s${i}`, (weights.length - i) * 7, [kg == null ? [40, 25, FAIL] : [kg, 8, FAIL]]),
  );

describe('mostImproved', () => {
  const opts = { windowDays: 90, minSessions: 4, now: NOW, loadless: () => false };

  it('ranks by the estimate gain between the first two and the last two sessions', () => {
    const ranked = mostImproved(
      new Map([
        ['bench', weekly(100, 102, 104, 110, 112)],
        ['squat', weekly(140, 140, 150, 180)],
        ['curl', weekly(30, 30, 30, 30)],
      ]),
      opts,
    );
    expect(ranked.map((r) => r.exerciseId)).toEqual(['squat', 'bench']);
    const at8 = 1 + 8 / 30;
    expect(ranked[0].firstE1rmKg).toBeCloseTo(140 * at8, 5);
    expect(ranked[0].lastE1rmKg).toBeCloseTo(180 * at8, 5);
    expect(ranked[0].deltaPct).toBeCloseTo((40 / 140) * 100, 5);
  });

  it('needs enough rated sessions inside the window and ignores unrated ones', () => {
    expect(mostImproved(new Map([['bench', weekly(100, 110, 120)]]), opts)).toEqual([]);
    expect(mostImproved(new Map([['bench', weekly(100, null, 110, null, 120)]]), opts)).toEqual([]);
    const old = weekly(100, 110, 120, 130).map((s) => ({
      ...s,
      finishedAt: s.finishedAt - 200 * DAY,
    }));
    expect(mostImproved(new Map([['bench', old]]), opts)).toEqual([]);
  });

  it('drops an exercise that went backwards, and a rise inside normal variation', () => {
    expect(mostImproved(new Map([['bench', weekly(120, 120, 110, 100)]]), opts)).toEqual([]);
    // +2.9 % is the day, not an improvement; +3.1 % is.
    expect(mostImproved(new Map([['bench', weekly(100, 100, 102.9, 102.9)]]), opts)).toEqual([]);
    expect(mostImproved(new Map([['bench', weekly(100, 100, 103.1, 103.1)]]), opts)).toHaveLength(
      1,
    );
  });

  it('compares the first sessions only at sets comparable with the last best', () => {
    // The first two sessions were heavy triples; the last two are sets of 12.
    // Against the triples nothing compares, so no improvement is claimed.
    const triples = [session('a', 28, [[120, 3, FAIL]]), session('b', 21, [[120, 3, FAIL]])];
    const twelves = [session('c', 14, [[80, 12, FAIL]]), session('d', 7, [[82.5, 12, FAIL]])];
    expect(mostImproved(new Map([['bench', [...triples, ...twelves]]]), opts)).toEqual([]);
  });

  it('never ranks a body-weight exercise', () => {
    const loadless = { ...opts, loadless: (id: string) => id === 'dips' };
    expect(mostImproved(new Map([['dips', weekly(10, 10, 20, 20)]]), loadless)).toEqual([]);
  });
});

describe('activeExercises', () => {
  it('lists exercises trained in the window, most recent first, with their session count', () => {
    const active = activeExercises(
      new Map([
        ['bench', weekly(100, 100, 100)],
        ['squat', [session('sq', 2, [[100, 5]])]],
        ['row', [session('rw', 60, [[100, 5]])]],
      ]),
      { windowDays: 30, now: NOW },
    );
    expect(active.map((a) => [a.exerciseId, a.sessions])).toEqual([
      ['squat', 1],
      ['bench', 3],
    ]);
  });
});

describe('weeklyTops', () => {
  it('keeps the heaviest set per trained week, Monday-first, oldest first, capped', () => {
    // NOW is Monday 2026-10-12: 1 and 3 days ago sit in the previous week, 8 the one before.
    const points = series([
      session('a', 8, [[80, 5]]),
      session('b', 3, [[82.5, 5]]),
      session('c', 1, [[85, 3]]),
      session('d', 0, [[84, 5]]),
    ]);
    const weeks = weeklyTops(points, { weeks: 6 });
    expect(weeks.map((w) => [w.topKg, w.sessions])).toEqual([
      [80, 1],
      [85, 2],
      [84, 1],
    ]);
    expect(new Date(weeks[1].weekStart).getDay()).toBe(1);
    expect(weeklyTops(points, { weeks: 2 }).map((w) => w.topKg)).toEqual([85, 84]);
  });
});
