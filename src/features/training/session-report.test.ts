import { describe, expect, it } from 'vitest';

import type { PlannedSlot, SetLog } from '@/db/schema';

import {
  buildSessionReport,
  COMPARABLE_SECONDS,
  durationText,
  missedSetsOf,
  pickTopExercise,
  plannedSetCount,
  topSetOf,
  type TopCandidate,
} from './session-report';

const T = new Date(2026, 10, 24, 18, 0).getTime();
const MIN = 60_000;

let seq = 0;
const set = (
  exerciseId: string,
  weightKg: number,
  reps: number,
  atMin: number,
  over: Partial<SetLog> = {},
) =>
  ({
    id: `s${++seq}`,
    workoutLogId: 'l1',
    exerciseId,
    setNumber: 1,
    weightKg,
    reps,
    rpe: null,
    rir: null,
    isWarmup: false,
    isFailure: false,
    notes: null,
    restBeforeSeconds: null,
    load: null,
    createdAt: new Date(T + atMin * MIN),
    updatedAt: null,
    ...over,
  }) satisfies SetLog;

const slot = (exerciseId: string, sets: number, over: Partial<PlannedSlot> = {}): PlannedSlot => ({
  slotId: `slot-${exerciseId}`,
  exerciseId,
  name: exerciseId,
  setGroups: [{ sets, reps: 8 }],
  restSeconds: 120,
  badges: [],
  alternativeExerciseIds: [],
  ...over,
});

const candidate = (over: Partial<TopCandidate> & { exerciseId: string }): TopCandidate => ({
  name: over.exerciseId,
  topKg: 100,
  topReps: 5,
  record: null,
  volumeKg: 1000,
  setCount: 3,
  progress: null,
  strengthKg: null,
  ...over,
});

const heaviest = { kind: 'weight' as const, weightKg: 100, reps: 5, e1rmKg: 116.7 };

describe('topSetOf', () => {
  it('is the heaviest set, a tie going to more reps', () => {
    expect(
      topSetOf([set('b', 100, 5, 1), set('b', 102.5, 3, 2), set('b', 102.5, 4, 3)]),
    ).toMatchObject({ weightKg: 102.5, reps: 4 });
    expect(topSetOf([])).toBeNull();
  });
});

describe('pickTopExercise', () => {
  it('is the biggest 8-week progress, ahead of any record', () => {
    const top = pickTopExercise([
      candidate({ exerciseId: 'bench', progress: 0.04 }),
      candidate({ exerciseId: 'squat', progress: 0.07, record: heaviest }),
      candidate({ exerciseId: 'deadlift', record: heaviest, strengthKg: 200 }),
      candidate({ exerciseId: 'row', volumeKg: 9000 }),
    ]);
    expect(top).toMatchObject({
      exerciseId: 'squat',
      reason: 'progress',
      gain: 0.07,
      record: null,
    });
  });

  it('with no progress anywhere, the strongest record of the session, carrying its words', () => {
    const curl = { kind: 'reps' as const, weightKg: 40, reps: 13, e1rmKg: null };
    const top = pickTopExercise([
      candidate({ exerciseId: 'bench' }),
      candidate({ exerciseId: 'curl', record: curl, strengthKg: 50 }),
      candidate({ exerciseId: 'deadlift', record: heaviest, strengthKg: 180 }),
    ]);
    expect(top).toMatchObject({
      exerciseId: 'deadlift',
      reason: 'record',
      gain: null,
      record: heaviest,
    });
    // With no estimate, the record's top weight decides.
    expect(
      pickTopExercise([
        candidate({ exerciseId: 'dips', record: curl, topKg: 20 }),
        candidate({ exerciseId: 'pullups', record: curl, topKg: 10 }),
      ]),
    ).toMatchObject({ exerciseId: 'dips', reason: 'record' });
  });

  it('with neither, the most volume (a tie going to more sets)', () => {
    expect(
      pickTopExercise([
        candidate({ exerciseId: 'a', volumeKg: 2000, setCount: 3 }),
        candidate({ exerciseId: 'b', volumeKg: 2000, setCount: 4 }),
        candidate({ exerciseId: 'c', volumeKg: 1500, setCount: 5 }),
      ]),
    ).toMatchObject({ exerciseId: 'b', reason: 'volume' });
  });

  it('with no progress and no record it falls through to volume', () => {
    expect(pickTopExercise([candidate({ exerciseId: 'bench', strengthKg: 120 })])).toMatchObject({
      reason: 'volume',
      gain: null,
      record: null,
    });
  });

  it('is null with nothing logged', () => {
    expect(pickTopExercise([])).toBeNull();
  });
});

describe('missedSetsOf and plannedSetCount', () => {
  it('counts skipped rows, or what was left of a skipped exercise', () => {
    expect(missedSetsOf(slot('bench', 4, { skippedSets: [2, 3] }), 2)).toBe(2);
    expect(missedSetsOf(slot('bench', 4, { skipped: { at: 1 } }), 2)).toBe(2);
    expect(missedSetsOf(slot('bench', 4, { skipped: { at: 1 } }), 0)).toBe(4);
    expect(missedSetsOf(slot('bench', 4), 4)).toBe(0);
  });

  it('the plan is the planned exercises: one added today is not part of it', () => {
    expect(plannedSetCount([slot('a', 4), slot('b', 3), slot('c', 1, { added: { at: 1 } })])).toBe(
      7,
    );
  });
});

describe('durationText', () => {
  it('reads minutes, then hours and minutes', () => {
    expect(durationText(20)).toBe('0m');
    expect(durationText(45 * 60)).toBe('45m');
    expect(durationText(65 * 60)).toBe('1h 05m');
  });
});

describe('buildSessionReport', () => {
  const nameOf = (id: string, fallback?: string) => fallback ?? id.toUpperCase();
  const log = {
    startedAt: new Date(T),
    durationSeconds: 40 * 60,
    completedAt: new Date(T + 40 * MIN),
    plannedSnapshot: [
      slot('bench', 3),
      slot('fly', 3, { skipped: { at: 1 }, name: 'Cable fly' }),
      slot('row', 3, { skippedSets: [2] }),
    ],
  };
  const sets = [
    set('bench', 100, 5, 8),
    set('bench', 100, 5, 11, { restBeforeSeconds: 130 }),
    set('bench', 100, 4, 14, { restBeforeSeconds: 125 }),
    set('row', 80, 8, 20, { restBeforeSeconds: 200 }),
    set('row', 80, 8, 23, { restBeforeSeconds: 120 }),
  ];

  it('lists each exercise with its sets in logging order, then the ones missed outright', () => {
    const report = buildSessionReport({
      log,
      sets,
      nameOf,
      records: new Map([['row', { kind: 'weight', weightKg: 80, reps: 8, e1rmKg: null }]]),
      loadless: new Set(),
      previous: null,
      defaultRestSeconds: 120,
    });
    expect(
      report.exercises.map((e) => [e.exerciseId, e.sets.length, e.missed, e.record?.kind ?? null]),
    ).toEqual([
      ['bench', 3, 0, null],
      ['row', 2, 1, 'weight'],
      ['fly', 0, 3, null],
    ]);
    // A missed exercise keeps its plan name when the catalog has none to give.
    expect(report.exercises[2].name).toBe('Cable fly');
    expect(report.setsDone).toBe(5);
    expect(report.setsPlanned).toBe(9);
    expect(report.missedSets).toBe(4);
    expect(report.volumeKg).toBe(100 * 5 * 2 + 100 * 4 + 80 * 8 * 2);
    expect(report.vsLast).toBeNull();
  });

  it('compares with the previous run of the split: totals and each top set', () => {
    const previous = {
      log: {
        id: 'l0',
        weekNumber: 1,
        completedAt: new Date(T - 7 * 24 * 60 * MIN),
        durationSeconds: 45 * 60,
      },
      sets: [set('bench', 95, 5, -10000), set('bench', 95, 5, -9997), set('row', 80, 8, -9990)],
    };
    const report = buildSessionReport({
      log,
      sets,
      nameOf,
      records: new Map(),
      loadless: new Set(),
      previous,
      defaultRestSeconds: 120,
    });
    expect(report.vsLast).toMatchObject({
      logId: 'l0',
      weekNumber: 1,
      volumeDeltaKg: 2680 - (95 * 5 * 2 + 80 * 8),
      setsDelta: 2,
      durationDeltaSeconds: -5 * 60,
    });
    const bench = report.exercises.find((e) => e.exerciseId === 'bench')!;
    expect(bench.vsLast).toMatchObject({ weightKg: 95, reps: 5 });
    expect(bench.vsLast?.e1rmGain).toBeCloseTo((100 * (1 + 5 / 30)) / (95 * (1 + 5 / 30)) - 1);
    // Not trained last time: nothing to compare it with.
    expect(report.exercises.find((e) => e.exerciseId === 'fly')?.vsLast).toBeNull();
  });

  it('shows an estimate change only between sets that compare', () => {
    const previous = (prior: SetLog[]) => ({
      log: {
        id: 'l0',
        weekNumber: 1,
        completedAt: new Date(T - 7 * 24 * 60 * MIN),
        durationSeconds: 0,
      },
      sets: prior,
    });
    const gain = (prior: SetLog[], loadless: ReadonlySet<string> = new Set()) =>
      buildSessionReport({
        log,
        sets,
        nameOf,
        records: new Map(),
        loadless,
        previous: previous(prior),
        defaultRestSeconds: 120,
      }).exercises.find((e) => e.exerciseId === 'bench')?.vsLast?.e1rmGain;
    // Today's bench is unrated 5s; against 12s (another rep range) nothing compares.
    expect(gain([set('bench', 70, 12, -10000)])).toBeNull();
    // Nor against a rated set: rated with rated, unrated with unrated.
    expect(gain([set('bench', 95, 5, -10000, { rir: 2 })])).toBeNull();
    // Body-weight kit has no estimate to compare.
    expect(gain([set('bench', 95, 5, -10000)], new Set(['bench']))).toBeNull();
  });

  it('leaves the length out of the comparison when last time was a session left open', () => {
    const report = buildSessionReport({
      log,
      sets,
      nameOf,
      records: new Map(),
      loadless: new Set(),
      previous: {
        log: {
          id: 'l0',
          weekNumber: 1,
          completedAt: null,
          durationSeconds: COMPARABLE_SECONDS + 1,
        },
        sets: [set('bench', 95, 5, -10000)],
      },
      defaultRestSeconds: 120,
    });
    expect(report.vsLast?.durationDeltaSeconds).toBeNull();
  });

  it('times the session from its start to the end it was filed with, using the recorded rests', () => {
    const report = buildSessionReport({
      log,
      sets,
      nameOf,
      records: new Map(),
      loadless: new Set(),
      previous: null,
      defaultRestSeconds: 120,
    });
    expect(report.timing).toMatchObject({ totalSeconds: 40 * 60, leadInSeconds: 8 * 60 });
    expect(report.timing?.rest).toMatchObject({
      measured: 4,
      takenSeconds: Math.round((130 + 125 + 200 + 120) / 4),
    });
  });

  it('has no timing with nothing logged', () => {
    expect(
      buildSessionReport({
        log,
        sets: [],
        nameOf,
        records: new Map(),
        loadless: new Set(),
        previous: null,
        defaultRestSeconds: 120,
      }).timing,
    ).toBeNull();
  });
});
