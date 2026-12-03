import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  exercises,
  routines,
  setLogs,
  users,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
  type WorkoutStatus,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { recoveryWarningFor } = await import('./recovery.repo');

/** Wednesday 2026-11-04, 18:00 local. */
const NOW = new Date(2026, 10, 4, 18);

/** Two upper days and a lower one; no week configs, so every slot plans 3 sets. */
const seed = () => {
  db.insert(users).values({ id: 'u1', email: null, authKind: 'local' }).run();
  db.insert(exercises)
    .values([
      {
        id: 'bench',
        name: 'Bench',
        category: 'chest',
        primaryMuscles: ['chest'],
        secondaryMuscles: ['triceps', 'front_delts'],
      },
      {
        id: 'row',
        name: 'Row',
        category: 'back',
        primaryMuscles: ['mid_back', 'lats'],
        secondaryMuscles: ['biceps'],
      },
      {
        id: 'squat',
        name: 'Squat',
        category: 'legs',
        primaryMuscles: ['quads', 'glutes'],
        secondaryMuscles: ['hamstrings'],
      },
    ])
    .run();
  db.insert(routines).values({ id: 'r', programId: 'p', name: '', orderIndex: 0 }).run();
  db.insert(workoutDays)
    .values([
      { id: 'upper-a', routineId: 'r', name: 'Upper A', orderIndex: 0 },
      { id: 'lower', routineId: 'r', name: 'Lower', orderIndex: 1 },
      { id: 'upper-b', routineId: 'r', name: 'Upper B', orderIndex: 2 },
    ])
    .run();
  db.insert(workoutDayExercises)
    .values([
      { id: 's1', workoutDayId: 'upper-a', exerciseId: 'bench', orderIndex: 0 },
      { id: 's2', workoutDayId: 'upper-a', exerciseId: 'row', orderIndex: 1 },
      { id: 's3', workoutDayId: 'lower', exerciseId: 'squat', orderIndex: 0 },
      { id: 's4', workoutDayId: 'upper-b', exerciseId: 'row', orderIndex: 0 },
      { id: 's5', workoutDayId: 'upper-b', exerciseId: 'bench', orderIndex: 1 },
    ])
    .run();
};

let setCount = 0;
/** A session of upper A with three working sets of bench and of rows, and squat warm-ups. */
const session = (input: {
  id: string;
  completedAt: Date;
  userId?: string;
  status?: WorkoutStatus;
}) => {
  db.insert(workoutLogs)
    .values({
      id: input.id,
      userId: input.userId ?? 'u1',
      userProgramId: 'up1',
      workoutDayId: 'upper-a',
      weekNumber: 1,
      status: input.status ?? 'completed',
      startedAt: new Date(input.completedAt.getTime() - 3_600_000),
      completedAt: input.completedAt,
    })
    .run();
  const set = (exerciseId: string, setNumber: number, isWarmup = false) => ({
    id: `set-${++setCount}`,
    workoutLogId: input.id,
    exerciseId,
    setNumber,
    weightKg: 60,
    reps: 8,
    isWarmup,
  });
  db.insert(setLogs)
    .values([
      ...[1, 2, 3].map((n) => set('bench', n)),
      ...[1, 2, 3].map((n) => set('row', n)),
      // Warm-ups are no training: the squat stays fresh.
      ...[1, 2, 3, 4].map((n) => set('squat', n, true)),
    ])
    .run();
};

describe('recoveryWarningFor', () => {
  beforeEach(() => {
    for (const t of [setLogs, workoutLogs, workoutDayExercises, workoutDays, routines, exercises])
      db.delete(t).run();
    db.delete(users).run();
    seed();
  });

  it('warns on an upper day the day after one, naming what they share', () => {
    session({ id: 'l1', completedAt: new Date(2026, 10, 3, 19) });
    expect(recoveryWarningFor('u1', 'upper-b', 1, NOW)).toEqual({
      kind: 'overlap',
      daysAgo: 1,
      // Three sets each, in the day's order; the helpers (triceps, biceps) got 1.5 and are fresh.
      shared: ['mid_back', 'lats', 'chest'],
    });
  });

  it('says today for a session finished earlier the same day', () => {
    session({ id: 'l1', completedAt: new Date(2026, 10, 4, 7) });
    expect(recoveryWarningFor('u1', 'upper-b', 1, NOW)?.daysAgo).toBe(0);
  });

  it('stays quiet on the other half of the body, warm-up sets included', () => {
    session({ id: 'l1', completedAt: new Date(2026, 10, 3, 19) });
    expect(recoveryWarningFor('u1', 'lower', 1, NOW)).toBeNull();
  });

  // Calendar days, not hours: Monday evening to Wednesday morning has Tuesday's rest between.
  it('a rest day between them is enough, however few hours it spans', () => {
    session({ id: 'l1', completedAt: new Date(2026, 10, 2, 22) });
    expect(recoveryWarningFor('u1', 'upper-b', 1, new Date(2026, 10, 4, 7))).toBeNull();
  });

  it('reads only the lifter’s own finished sessions', () => {
    db.insert(users).values({ id: 'u2', email: null, authKind: 'local' }).run();
    session({ id: 'other', completedAt: new Date(2026, 10, 3, 19), userId: 'u2' });
    session({ id: 'abandoned', completedAt: new Date(2026, 10, 3, 20), status: 'abandoned' });
    expect(recoveryWarningFor('u1', 'upper-b', 1, NOW)).toBeNull();
  });

  it('an empty id reads nothing', () => {
    session({ id: 'l1', completedAt: new Date(2026, 10, 3, 19) });
    expect(recoveryWarningFor('', 'upper-b', 1, NOW)).toBeNull();
  });
});
