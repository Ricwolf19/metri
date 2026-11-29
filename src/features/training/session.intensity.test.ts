import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  exercises,
  routines,
  users,
  weekConfigs,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
  type NewWeekConfig,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { splitPreview, startWorkout } = await import('./session.repo');

const UP = 'up1';

const routine = (
  id: string,
  orderIndex: number,
  name: string,
  over: { programId?: string; weeks?: number } = {},
) =>
  db
    .insert(routines)
    .values({
      id,
      programId: over.programId ?? 'prog',
      name,
      orderIndex,
      durationWeeks: over.weeks ?? 4,
      userProgramId: UP,
    })
    .run();

/** A split of `routineId` planning `exerciseIds`; slot ids are `${id}-${index}`. */
const split = (id: string, routineId: string, orderIndex: number, name: string, ids: string[]) => {
  db.insert(workoutDays).values({ id, routineId, name, orderIndex, userProgramId: UP }).run();
  ids.forEach((exerciseId, i) =>
    db
      .insert(workoutDayExercises)
      .values({ id: `${id}-${i}`, workoutDayId: id, exerciseId, orderIndex: i, userProgramId: UP })
      .run(),
  );
};

/** Week `week` of a slot: four sets of `reps`, the rest as `extra` says. */
const config = (slotId: string, week: number, reps: number, extra: Partial<NewWeekConfig> = {}) =>
  db
    .insert(weekConfigs)
    .values({
      id: `${slotId}@${week}`,
      workoutDayExerciseId: slotId,
      weekNumber: week,
      sets: 4,
      reps,
      ...extra,
    })
    .run();

describe('an RPE or %1RM week in the session', () => {
  beforeEach(() => {
    for (const t of [
      weekConfigs,
      workoutDayExercises,
      workoutDays,
      routines,
      workoutLogs,
      exercises,
      users,
    ])
      db.delete(t).run();
    db.insert(users).values({ id: 'u1', email: null, authKind: 'local' }).run();
    db.insert(exercises)
      .values(
        ['bench', 'row'].map((id) => ({
          id,
          name: id,
          category: 'chest' as const,
          primaryMuscles: [],
        })),
      )
      .run();
    routine('r1', 0, 'Phase 1');
    split('d', 'r1', 0, 'Day', ['bench', 'row']);
    config('d-0', 1, 5, { intensityType: 'rpe', intensityValue: 8 });
    config('d-1', 1, 8, { intensityType: 'percentage', intensityValue: 75 });
  });

  it('carries the RPE and the percentage into the snapshot, where they used to drop', () => {
    const log = startWorkout('u1', UP, 'd', 1);
    expect(log.plannedSnapshot?.map((p) => p.setGroups)).toEqual([
      [{ sets: 4, reps: 5, rpe: 8 }],
      [{ sets: 4, reps: 8, percent1Rm: 75 }],
    ]);
    // The preview reads the same expansion.
    expect(splitPreview('d', 1, 'en').map((r) => r.groups)).toEqual(
      log.plannedSnapshot?.map((p) => p.setGroups),
    );
  });
});
