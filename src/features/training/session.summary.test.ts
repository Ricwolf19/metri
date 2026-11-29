import { beforeEach, describe, expect, it, vi } from 'vitest';

import { eq } from 'drizzle-orm';

import {
  exercises,
  routines,
  setLogs,
  users,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
  type PlannedSlot,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { fromKgHalf } = await import('./progression');
const { getWorkout, previousSplitSession, sessionSummary } = await import('./session.repo');
const { sessionReport } = await import('./session-report.repo');

const log = (id: string, status: 'completed' | 'in_progress', startedAt = Date.now()) =>
  db
    .insert(workoutLogs)
    .values({
      id,
      userId: 'u1',
      userProgramId: 'up1',
      workoutDayId: 'day-a',
      weekNumber: 1,
      status,
      startedAt: new Date(startedAt),
      completedAt: status === 'completed' ? new Date(startedAt + 3_600_000) : null,
    })
    .run();
const set = (
  id: string,
  logId: string,
  exerciseId: string,
  weightKg: number,
  reps: number,
  at: number,
  effort: { rir?: number; isFailure?: boolean } = {},
) =>
  db
    .insert(setLogs)
    .values({
      id,
      workoutLogId: logId,
      exerciseId,
      setNumber: 1,
      weightKg,
      reps,
      createdAt: new Date(at),
      ...effort,
    })
    .run();

describe('sessionSummary exercises', () => {
  beforeEach(() => {
    db.delete(setLogs).run();
    db.delete(workoutLogs).run();
    db.delete(exercises).run();
    db.delete(users).run();
    db.insert(users).values({ id: 'u1', email: null, authKind: 'local' }).run();
    db.insert(exercises)
      .values([
        { id: 'barbell-bench-press', name: 'Bench Press', category: 'chest', primaryMuscles: [] },
        { id: 'u1-row', name: 'Pendlay Row', category: 'back', primaryMuscles: [] },
      ])
      .run();
  });

  it('keeps the volume whole in a lb gym: 100 lb × 20 reads 2000 lb, not 1999.5', () => {
    // Rounded to whole kg first (907 kg), the lb reading drifted half a pound.
    log('lb', 'completed');
    set('s1', 'lb', 'barbell-bench-press', 100 * 0.45359237, 20, Date.now());
    expect(fromKgHalf(sessionSummary('lb').volumeKg, 'lb')).toBe(2000);
  });

  /** Two finished sessions of the bench at 100 × 5, the baseline every case below reads. */
  const baseline = () => {
    log('old1', 'completed', 1_000);
    set('o1', 'old1', 'barbell-bench-press', 100, 5, 1_000);
    log('old2', 'completed', 2_000);
    set('o2', 'old2', 'barbell-bench-press', 100, 5, 2_000);
  };

  it('lists every exercise with its top set in logging order and its record, if any', () => {
    baseline();
    log('live', 'in_progress', 3_000);
    set('s1', 'live', 'u1-row', 80, 8, 3_000);
    set('s2', 'live', 'barbell-bench-press', 100, 6, 4_000);
    set('s3', 'live', 'barbell-bench-press', 102.5, 3, 5_000);

    const summary = sessionSummary('live', 'es');
    expect(summary.exercises).toEqual([
      // The row's first session: its baseline, never a record.
      {
        exerciseId: 'u1-row',
        name: 'Pendlay Row',
        topKg: 80,
        topReps: 8,
        isPr: false,
        record: null,
        baseline: true,
        loadless: false,
      },
      // 102.5 is the heaviest ever, but 100 × 6 is the strongest set ever: that is the record.
      {
        exerciseId: 'barbell-bench-press',
        name: 'Press banca',
        topKg: 102.5,
        topReps: 3,
        isPr: true,
        record: { kind: 'e1rm', weightKg: 100, reps: 6, e1rmKg: expect.closeTo(120, 6) },
        baseline: false,
        loadless: false,
      },
    ]);
    // The share card counts the same stars.
    expect(summary.prs).toEqual(['Press banca']);
    expect(summary.setCount).toBe(3);
  });

  it('the first two sessions of an exercise set its baseline, whatever they hold', () => {
    log('first', 'completed', 1_000);
    set('f1', 'first', 'barbell-bench-press', 60, 8, 1_000);
    log('second', 'completed', 2_000);
    set('f2', 'second', 'barbell-bench-press', 80, 8, 2_000);
    expect(sessionSummary('first').exercises[0]).toMatchObject({ isPr: false, baseline: true });
    expect(sessionSummary('second').exercises[0]).toMatchObject({ isPr: false, baseline: true });
  });

  it('a tie, or a better effort rating alone, is never a record', () => {
    baseline();
    log('tie', 'completed', 3_000);
    set('t1', 'tie', 'barbell-bench-press', 100, 5, 3_000);
    expect(sessionSummary('tie').exercises[0]).toMatchObject({ isPr: false, baseline: false });

    // 100 × 5 to failure, then 100 × 5 with two in reserve: nothing new on the bar.
    log('rated', 'completed', 4_000);
    set('r1', 'rated', 'barbell-bench-press', 100, 5, 4_000, { rir: 2 });
    expect(sessionSummary('rated').exercises[0].record).toBeNull();
    expect(sessionSummary('rated').prs).toEqual([]);
  });

  it("reads only the lifter's own history: another account's sets never block a record", () => {
    baseline();
    db.insert(workoutLogs)
      .values({
        id: 'theirs',
        userId: 'u2',
        userProgramId: 'up9',
        workoutDayId: 'day-a',
        weekNumber: 1,
        status: 'completed',
        startedAt: new Date(2_500),
        completedAt: new Date(2_600),
      })
      .run();
    set('x1', 'theirs', 'barbell-bench-press', 200, 5, 2_500);
    log('live', 'completed', 3_000);
    set('s1', 'live', 'barbell-bench-press', 105, 5, 3_000);
    expect(sessionSummary('live').exercises[0].record).toMatchObject({ weightKg: 105 });
  });
});

describe('sessionSummary top exercise and plan', () => {
  const at = (day: number, hour = 18) => new Date(2026, 10, day, hour).getTime();
  const run = (
    id: string,
    dayId: string,
    startedAt: number,
    status: 'completed' | 'in_progress' = 'completed',
    snapshot: PlannedSlot[] = [],
  ) =>
    db
      .insert(workoutLogs)
      .values({
        id,
        userId: 'u1',
        userProgramId: 'up1',
        workoutDayId: dayId,
        weekNumber: 1,
        status,
        startedAt: new Date(startedAt),
        completedAt: status === 'completed' ? new Date(startedAt + 3_600_000) : null,
        durationSeconds: status === 'completed' ? 3600 : null,
        plannedSnapshot: snapshot,
      })
      .run();
  const planned = (exerciseId: string, sets: number, extra: Partial<PlannedSlot> = {}) => ({
    slotId: `slot-${exerciseId}`,
    exerciseId,
    name: exerciseId,
    setGroups: [{ sets, reps: 8 }],
    restSeconds: 120,
    badges: [],
    alternativeExerciseIds: [],
    ...extra,
  });

  beforeEach(() => {
    db.delete(setLogs).run();
    db.delete(workoutLogs).run();
    db.delete(exercises).run();
    db.insert(exercises)
      .values([
        { id: 'barbell-bench-press', name: 'Bench Press', category: 'chest', primaryMuscles: [] },
        { id: 'u1-row', name: 'Pendlay Row', category: 'back', primaryMuscles: [] },
      ])
      .run();
  });

  /** Three weekly sessions, from five weeks back: bench at `bench[i]` × 5, row at 80 × 8. */
  const weeks = (bench: number[]) =>
    [-11, -4, 3].forEach((day, i) => {
      run(`w${i}`, 'day-a', at(day));
      set(`w${i}-b`, `w${i}`, 'barbell-bench-press', bench[i], 5, at(day, 18));
      set(`w${i}-r`, `w${i}`, 'u1-row', 80, 8, at(day, 19));
    });

  it('the top exercise is the biggest progress against the median of the weeks before', () => {
    // The median is 100: the best (110) or the last (110) would call today's 105 a drop.
    weeks([100, 95, 110]);
    run('today', 'day-a', at(24));
    set('n1', 'today', 'barbell-bench-press', 105, 5, at(24, 18));
    // +2.5 % on the row is the day, not progress.
    set('n2', 'today', 'u1-row', 82, 8, at(24, 19));

    const { top } = sessionSummary('today');
    expect(top).toMatchObject({
      exerciseId: 'barbell-bench-press',
      reason: 'progress',
      topKg: 105,
      topReps: 5,
      record: null,
    });
    expect(top?.gain).toBeCloseTo(105 / 100 - 1);
  });

  it('progress needs three comparable sessions reaching back three weeks', () => {
    // Two weeks of history only: the learning weeks are not strength.
    run('w0', 'day-a', at(10));
    set('w0-b', 'w0', 'barbell-bench-press', 100, 5, at(10, 18));
    run('w1', 'day-a', at(17));
    set('w1-b', 'w1', 'barbell-bench-press', 100, 5, at(17, 18));
    run('today', 'day-a', at(24));
    set('n1', 'today', 'barbell-bench-press', 110, 5, at(24, 18));
    expect(sessionSummary('today').top).toMatchObject({ reason: 'record' });
  });

  it('a one-week routine compares with the last split of the same name in the enrollment', () => {
    // Foundations' phase 3: every week is its own routine, so every week's
    // "Side A" is a new split and the same-split rule finds nothing.
    db.delete(workoutDays).run();
    db.insert(workoutDays)
      .values([
        { id: 'w3-a', routineId: 'r3w3', name: 'Side A', orderIndex: 0 },
        { id: 'w4-a', routineId: 'r3w4', name: 'Side A', orderIndex: 0 },
        { id: 'w4-b', routineId: 'r3w4', name: 'Side B', orderIndex: 1 },
      ])
      .run();
    run('w3-run', 'w3-a', at(17));
    set('p1', 'w3-run', 'barbell-bench-press', 100, 5, at(17, 18));
    // Later, but another split: never "last time" for Side A.
    run('b-run', 'w4-b', at(20));
    set('p2', 'b-run', 'barbell-bench-press', 120, 5, at(20, 18));
    run('w4-run', 'w4-a', at(24));
    set('n1', 'w4-run', 'barbell-bench-press', 105, 5, at(24, 18));

    expect(previousSplitSession(getWorkout('w4-run')!)?.log.id).toBe('w3-run');
    // The very same split still wins when it has run before.
    run('w4-again', 'w4-a', at(26));
    expect(previousSplitSession(getWorkout('w4-again')!)?.log.id).toBe('w4-run');
  });

  it('compares with the newest twin of the split, the session "Last training" shows', () => {
    // Foundations' phase 1: one session on three days, each holding the same exercises.
    for (const t of [workoutDayExercises, workoutDays, routines]) db.delete(t).run();
    db.insert(routines)
      .values({
        id: 'r1',
        programId: 'prog',
        name: '',
        orderIndex: 0,
        durationWeeks: 4,
        userProgramId: 'up1',
      })
      .run();
    db.insert(workoutDays)
      .values(
        ['s1', 's2', 's3', 'other'].map((id, orderIndex) => ({
          id,
          routineId: 'r1',
          name: id,
          orderIndex,
        })),
      )
      .run();
    const plan = (dayId: string, ids: string[]) =>
      ids.forEach((exerciseId, orderIndex) =>
        db
          .insert(workoutDayExercises)
          .values({ id: `${dayId}-${orderIndex}`, workoutDayId: dayId, exerciseId, orderIndex })
          .run(),
      );
    for (const day of ['s1', 's2', 's3']) plan(day, ['barbell-bench-press', 'u1-row']);
    plan('other', ['barbell-bench-press']);
    run('last-week-s2', 's2', at(18));
    run('monday-s1', 's1', at(23));
    // Newer, but not the same exercises: never "last time" for Session 2.
    run('tuesday-other', 'other', at(24));
    run('today-s2', 's2', at(25));

    expect(previousSplitSession(getWorkout('today-s2')!)?.log.id).toBe('monday-s1');
  });

  it('a later session never changes what an earlier one reads', () => {
    weeks([100, 100, 100]);
    run('mid', 'day-a', at(10));
    set('m1', 'mid', 'barbell-bench-press', 105, 5, at(10, 18));
    run('later', 'day-a', at(24));
    set('l1', 'later', 'barbell-bench-press', 120, 5, at(24, 18));
    // Read back after a heavier session: only what came before decides it.
    expect(sessionSummary('mid').top).toMatchObject({
      exerciseId: 'barbell-bench-press',
      reason: 'progress',
    });
    expect(sessionSummary('mid').exercises[0].record).toMatchObject({ weightKg: 105 });
  });

  it('counts the plan without what was added today, and a skipped exercise misses only what was left', () => {
    run('live', 'day-a', at(24), 'in_progress', [
      planned('barbell-bench-press', 4, { skipped: { at: 1 } }),
      planned('u1-row', 3),
      planned('extra', 1, { added: { at: 1 } }),
    ]);
    set('n1', 'live', 'barbell-bench-press', 100, 5, at(24, 18));
    set('n2', 'live', 'barbell-bench-press', 100, 5, at(24, 19));
    const summary = sessionSummary('live');
    expect(summary.plannedSets).toBe(7);
    // Two of four bench sets were done before it was skipped: two missed, not four.
    expect(summary.missedSets).toBe(2);
  });
});

describe('sessionReport', () => {
  beforeEach(() => {
    db.delete(setLogs).run();
    db.delete(workoutLogs).run();
    db.delete(exercises).run();
    db.insert(exercises)
      .values([
        { id: 'barbell-bench-press', name: 'Bench Press', category: 'chest', primaryMuscles: [] },
      ])
      .run();
  });

  it('reads one session whole: its summary, each exercise in its language, last time and its time', () => {
    const start = new Date(2026, 10, 24, 18).getTime();
    db.insert(workoutLogs)
      .values([
        {
          id: 'before',
          userId: 'u1',
          userProgramId: 'up1',
          workoutDayId: 'day-a',
          weekNumber: 1,
          status: 'completed',
          startedAt: new Date(start - 7 * 86_400_000),
          completedAt: new Date(start - 7 * 86_400_000 + 3_000_000),
          durationSeconds: 3000,
        },
        {
          id: 'now',
          userId: 'u1',
          userProgramId: 'up1',
          workoutDayId: 'day-a',
          weekNumber: 2,
          status: 'completed',
          startedAt: new Date(start),
          completedAt: new Date(start + 900_000),
          durationSeconds: 900,
        },
      ])
      .run();
    set('b1', 'before', 'barbell-bench-press', 95, 5, start - 7 * 86_400_000 + 600_000);
    set('n1', 'now', 'barbell-bench-press', 100, 5, start + 600_000);
    db.update(setLogs).set({ restBeforeSeconds: 150 }).where(eq(setLogs.id, 'n1')).run();
    set('n2', 'now', 'barbell-bench-press', 100, 5, start + 800_000);
    db.update(setLogs).set({ restBeforeSeconds: 140 }).where(eq(setLogs.id, 'n2')).run();

    const report = sessionReport('now', 'u1', 'es')!;
    // One session before is no 8-week history and still the baseline: the volume decides.
    expect(report.summary.top).toMatchObject({ reason: 'volume' });
    expect(report.exercises.map((e) => e.name)).toEqual(['Press banca']);
    // Last time's 95 × 5 and today's 100 × 5 compare: the estimate rose 100 / 95.
    expect(report.exercises[0].vsLast?.e1rmGain).toBeCloseTo(100 / 95 - 1);
    expect(report.vsLast).toMatchObject({ logId: 'before', weekNumber: 1, setsDelta: 1 });
    expect(report.timing).toMatchObject({ totalSeconds: 900, leadInSeconds: 600 });
    expect(sessionReport('missing', 'u1', 'en')).toBeNull();
    // Owner-scoped: the route is deep-linkable, another lifter reads nothing.
    expect(sessionReport('now', 'u2', 'en')).toBeNull();
  });

  it('reads an older session saved up to a late finish tap with the end at its last set', () => {
    // An older build saved two hours past the last set: that tail is no idle time.
    const start = new Date(2026, 10, 24, 18).getTime();
    db.insert(workoutLogs)
      .values({
        id: 'old',
        userId: 'u1',
        userProgramId: 'up1',
        workoutDayId: 'day-a',
        weekNumber: 1,
        status: 'completed',
        startedAt: new Date(start),
        completedAt: new Date(start + 3 * 3_600_000),
        durationSeconds: 3 * 3600,
      })
      .run();
    set('o1', 'old', 'barbell-bench-press', 100, 5, start + 600_000);
    set('o2', 'old', 'barbell-bench-press', 100, 5, start + 3_600_000);
    const report = sessionReport('old', 'u1', 'en')!;
    expect(report.timing).toMatchObject({ totalSeconds: 3600 });
  });
});
