import { asc, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  exercises,
  exerciseSettings,
  programs,
  routines,
  setLogs,
  userPrograms,
  users,
  weekConfigs,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { applySwap, startWorkout } = await import('./session.repo');
const { reorderSplitFromNowOn } = await import('./authoring.repo');
const { addSessionExercise } = await import('./session-add');

const U = 'u-1';
const UP = 'up-1';

/**
 * A phase whose splits repeat each other (full body A/B), a split that only
 * shares some exercises (C), and the next phase with the same exercise (D):
 * "from now on" reaches A's twin, never C's partial overlap or another phase.
 */
const seed = () => {
  for (const t of [
    setLogs,
    workoutLogs,
    weekConfigs,
    workoutDayExercises,
    workoutDays,
    routines,
    userPrograms,
    programs,
    exerciseSettings,
    exercises,
    users,
  ])
    db.delete(t).run();
  db.insert(users).values({ id: U, email: null, authKind: 'local' }).run();
  db.insert(exercises)
    .values(
      ['squat', 'bench', 'row', 'db-bench', 'curl', 'pulldown'].map((id) => ({
        id,
        name: id,
        category: 'chest' as const,
        primaryMuscles: ['chest'],
      })),
    )
    .run();
  db.insert(programs).values({ id: 'prog', userId: U, name: 'P', durationWeeks: 4 }).run();
  db.insert(userPrograms)
    .values({
      id: UP,
      userId: U,
      programId: 'prog',
      status: 'active',
      currentRoutineId: 'r1',
      currentWeek: 1,
    })
    .run();
  db.insert(routines)
    .values([
      { id: 'r1', programId: 'prog', name: '', orderIndex: 0, userProgramId: UP, durationWeeks: 4 },
      { id: 'r2', programId: 'prog', name: '', orderIndex: 1, userProgramId: UP, durationWeeks: 4 },
    ])
    .run();
  db.insert(workoutDays)
    .values([
      { id: 'a', routineId: 'r1', name: '', orderIndex: 0, userProgramId: UP },
      { id: 'b', routineId: 'r1', name: '', orderIndex: 1, userProgramId: UP },
      { id: 'c', routineId: 'r1', name: '', orderIndex: 2, userProgramId: UP },
      { id: 'd', routineId: 'r2', name: '', orderIndex: 0, userProgramId: UP },
    ])
    .run();
  const slots = (day: string, ids: string[]) =>
    ids.map((exerciseId, orderIndex) => ({
      id: `${day}-${orderIndex}`,
      workoutDayId: day,
      exerciseId,
      orderIndex,
      userProgramId: UP,
    }));
  db.insert(workoutDayExercises)
    .values([
      ...slots('a', ['squat', 'bench', 'row', 'pulldown', 'pulldown']),
      ...slots('b', ['squat', 'bench', 'row', 'pulldown', 'pulldown']),
      ...slots('c', ['bench', 'squat', 'curl']),
      ...slots('d', ['squat', 'bench', 'row']),
    ])
    .run();
};

const orderOf = (day: string) =>
  db
    .select({ id: workoutDayExercises.id })
    .from(workoutDayExercises)
    .where(eq(workoutDayExercises.workoutDayId, day))
    .orderBy(asc(workoutDayExercises.orderIndex))
    .all()
    .map((r) => r.id);
const slot = (id: string) =>
  db.select().from(workoutDayExercises).where(eq(workoutDayExercises.id, id)).all()[0];
const snapshot = (logId: string) =>
  db.select().from(workoutLogs).where(eq(workoutLogs.id, logId)).all()[0].plannedSnapshot!;
const swapBench = (logId: string, scope: Parameters<typeof applySwap>[0]['scope']) =>
  applySwap({
    logId,
    slotId: 'a-1',
    exerciseId: 'db-bench',
    exerciseName: 'db-bench',
    reason: 'preference',
    scope,
  });

describe('"from now on" reaches the twin splits of the phase', () => {
  beforeEach(seed);

  it('a cycle swap rewrites the same exercise on every split of the phase, never another phase', () => {
    swapBench(startWorkout(U, UP, 'a', 1).id, { kind: 'cycle' });
    expect(slot('a-1').exerciseId).toBe('db-bench');
    expect(slot('b-1')).toMatchObject({
      exerciseId: 'db-bench',
      alternativeExerciseIds: ['bench'],
    });
    // A split that shares the exercise is still the same exercise in the same phase.
    expect(slot('c-0').exerciseId).toBe('db-bench');
    expect(slot('d-1').exerciseId).toBe('bench');
  });

  it('"next N sessions" counts sessions of the exercise, whichever split they fall on', () => {
    swapBench(startWorkout(U, UP, 'a', 1).id, { kind: 'sessions', count: 3 });
    expect(slot('b-1').swap).toMatchObject({ exerciseId: 'db-bench', sessionsLeft: 2 });

    // B and C each spend one of the shared two.
    expect(snapshot(startWorkout(U, UP, 'b', 1).id)[1].exerciseId).toBe('db-bench');
    expect(slot('a-1').swap).toMatchObject({ sessionsLeft: 1 });
    expect(snapshot(startWorkout(U, UP, 'c', 1).id)[0].exerciseId).toBe('db-bench');
    expect(slot('a-1').swap).toBeNull();
    expect(slot('b-1').swap).toBeNull();
    expect(snapshot(startWorkout(U, UP, 'a', 1).id)[1].exerciseId).toBe('bench');
  });

  it('a reorder kept from now on reorders the identical split and leaves the others', () => {
    reorderSplitFromNowOn('a', ['a-2', 'a-0', 'a-1', 'a-3', 'a-4']);
    expect(orderOf('a')).toEqual(['a-2', 'a-0', 'a-1', 'a-3', 'a-4']);
    expect(orderOf('b')).toEqual(['b-2', 'b-0', 'b-1', 'b-3', 'b-4']);
    expect(orderOf('c')).toEqual(['c-0', 'c-1', 'c-2']);
    expect(orderOf('d')).toEqual(['d-0', 'd-1', 'd-2']);
  });

  it('pairs a repeated exercise with its own twin (the second pulldown stays the second)', () => {
    reorderSplitFromNowOn('a', ['a-4', 'a-0', 'a-1', 'a-2', 'a-3']);
    expect(orderOf('b')).toEqual(['b-4', 'b-0', 'b-1', 'b-2', 'b-3']);
  });

  it('ignores a slot added for today only', () => {
    reorderSplitFromNowOn('a', ['today-only', 'a-1', 'a-0', 'a-2', 'a-3', 'a-4']);
    expect(orderOf('a')).toEqual(['a-1', 'a-0', 'a-2', 'a-3', 'a-4']);
  });
});

describe('adding an exercise to a live session', () => {
  beforeEach(seed);

  it('today only: the snapshot gains it, the split does not', () => {
    const log = startWorkout(U, UP, 'c', 1);
    const entry = addSessionExercise({
      logId: log.id,
      userId: U,
      exerciseId: 'row',
      keep: false,
      locale: 'en',
    });
    expect(snapshot(log.id).at(-1)).toMatchObject({
      exerciseId: 'row',
      added: { at: expect.any(Number) },
      setGroups: [{ sets: 1, reps: 8 }],
    });
    expect(orderOf('c')).not.toContain(entry?.slotId);
    expect(orderOf('c')).toHaveLength(3);
  });

  it('kept: the split gains a real slot and the snapshot points at it', () => {
    const log = startWorkout(U, UP, 'c', 2);
    const entry = addSessionExercise({
      logId: log.id,
      userId: U,
      exerciseId: 'row',
      keep: true,
      locale: 'en',
    });
    expect(orderOf('c').at(-1)).toBe(entry?.slotId);
    expect(snapshot(log.id).at(-1)?.slotId).toBe(entry?.slotId);
    // The next session of the split opens with it.
    expect(snapshot(startWorkout(U, UP, 'c', 2).id).map((p) => p.exerciseId)).toContain('row');
  });
});

/**
 * Foundations' phase 3 is four one-week routines that make ONE phase
 * (`presetPhaseOrders`): "from now on" must reach every week's twin, not stop
 * at the week it was made in — and never reach phase 2 or another copy.
 */
describe('"from now on" across Foundations\' weekly phase-3 routines', () => {
  const F = 'metri-foundations';
  const OTHER = 'up-2';
  const SIDE_A = ['squat', 'bench', 'row', 'pulldown', 'pulldown'];

  beforeEach(() => {
    seed();
    db.insert(userPrograms)
      .values({ id: OTHER, userId: U, programId: F, status: 'paused', currentWeek: 1 })
      .run();
    const routine = (id: string, orderIndex: number, userProgramId = UP) => ({
      id,
      programId: F,
      name: '',
      orderIndex,
      userProgramId,
      durationWeeks: 1,
    });
    db.insert(routines)
      .values([
        { ...routine('f2', 2), durationWeeks: 4 },
        routine('w1', 3),
        routine('w2', 4),
        routine('w3', 5),
        // Another enrollment of the same preset: its own copy, never this one's twin.
        routine('x1', 3, OTHER),
      ])
      .run();
    const day = (id: string, routineId: string, orderIndex: number, userProgramId = UP) => ({
      id,
      routineId,
      name: '',
      orderIndex,
      userProgramId,
    });
    db.insert(workoutDays)
      .values([
        day('f2-a', 'f2', 0),
        day('w1-a', 'w1', 0),
        day('w1-b', 'w1', 1),
        day('w1-a2', 'w1', 2),
        day('w2-b', 'w2', 0),
        day('w2-a', 'w2', 1),
        day('w3-a', 'w3', 0),
        day('x1-a', 'x1', 0, OTHER),
      ])
      .run();
    const slots = (dayId: string, ids: string[], userProgramId = UP) =>
      ids.map((exerciseId, orderIndex) => ({
        id: `${dayId}-${orderIndex}`,
        workoutDayId: dayId,
        exerciseId,
        orderIndex,
        userProgramId,
      }));
    db.insert(workoutDayExercises)
      .values([
        ...slots('f2-a', SIDE_A),
        ...slots('w1-a', SIDE_A),
        ...slots('w1-b', ['curl', 'bench']),
        ...slots('w1-a2', SIDE_A),
        ...slots('w2-b', ['curl', 'bench']),
        ...slots('w2-a', SIDE_A),
        ...slots('w3-a', SIDE_A),
        ...slots('x1-a', SIDE_A, OTHER),
      ])
      .run();
  });

  const swapWeek1Bench = (scope: Parameters<typeof applySwap>[0]['scope']) =>
    applySwap({
      logId: startWorkout(U, UP, 'w1-a', 1).id,
      slotId: 'w1-a-1',
      exerciseId: 'db-bench',
      exerciseName: 'db-bench',
      reason: 'preference',
      scope,
    });

  it('a cycle swap made in week 1 reaches every week of the phase, never phase 2 or another copy', () => {
    swapWeek1Bench({ kind: 'cycle' });
    for (const id of ['w1-a-1', 'w1-a2-1', 'w1-b-1', 'w2-a-1', 'w2-b-1', 'w3-a-1'])
      expect(slot(id).exerciseId, id).toBe('db-bench');
    expect(slot('f2-a-1').exerciseId).toBe('bench');
    expect(slot('x1-a-1').exerciseId).toBe('bench');
  });

  it('"next N sessions" counts down on the twins of the later weeks too', () => {
    swapWeek1Bench({ kind: 'sessions', count: 3 });
    expect(slot('w2-a-1').swap).toMatchObject({ exerciseId: 'db-bench', sessionsLeft: 2 });
    expect(slot('w3-a-1').swap).toMatchObject({ exerciseId: 'db-bench', sessionsLeft: 2 });
    expect(slot('f2-a-1').swap).toBeNull();

    // Week 2 spends one of the shared two, wherever the twin sits.
    expect(snapshot(startWorkout(U, UP, 'w2-a', 1).id)[1].exerciseId).toBe('db-bench');
    expect(slot('w3-a-1').swap).toMatchObject({ sessionsLeft: 1 });
  });

  it('a reorder kept from now on reaches the identical splits of the later weeks', () => {
    reorderSplitFromNowOn('w1-a', ['w1-a-2', 'w1-a-0', 'w1-a-1', 'w1-a-3', 'w1-a-4']);
    expect(orderOf('w1-a2')).toEqual(['w1-a2-2', 'w1-a2-0', 'w1-a2-1', 'w1-a2-3', 'w1-a2-4']);
    expect(orderOf('w2-a')).toEqual(['w2-a-2', 'w2-a-0', 'w2-a-1', 'w2-a-3', 'w2-a-4']);
    expect(orderOf('w3-a')).toEqual(['w3-a-2', 'w3-a-0', 'w3-a-1', 'w3-a-3', 'w3-a-4']);
    // Phase 2 and the other enrollment keep their order; so does a split that only overlaps.
    expect(orderOf('f2-a')).toEqual(['f2-a-0', 'f2-a-1', 'f2-a-2', 'f2-a-3', 'f2-a-4']);
    expect(orderOf('x1-a')).toEqual(['x1-a-0', 'x1-a-1', 'x1-a-2', 'x1-a-3', 'x1-a-4']);
    expect(orderOf('w2-b')).toEqual(['w2-b-0', 'w2-b-1']);
  });
});
