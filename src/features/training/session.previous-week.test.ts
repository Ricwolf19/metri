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
const { previousWeekPlan } = await import('./session.repo');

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

/** Week `week` of a slot: `reps` reps, `rir` in reserve (or to failure with 0). */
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

const slot = (slotId: string, added?: { at: number }) => ({ slotId, ...(added ? { added } : {}) });

describe('previousWeekPlan', () => {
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
    routine('r1', 0, 'Phase 1');
    routine('r2', 1, 'Phase 2');
    split('p1-a', 'r1', 0, 'Upper', ['bench', 'row', 'pulldown', 'pulldown']);
    split('p1-b', 'r1', 1, 'Lower', ['squat', 'bench']);
    split('p2-a', 'r2', 0, 'Upper', ['bench', 'row', 'pulldown', 'pulldown']);
    split('p2-t', 'r2', 1, 'Push', ['squat', 'bench']);
    split('p2-c', 'r2', 2, 'Chest day', ['bench', 'fly']);
    for (let week = 1; week <= 4; week++) {
      config('p1-a-0', week, 10 - week, { rirMin: 4 - week, rirMax: 5 - week });
      config('p1-a-2', week, 10);
      config('p1-a-3', week, 12);
      config('p1-b-1', week, 15, { toFailure: true });
    }
  });

  it("reads the week before in the slot's own routine", () => {
    expect(previousWeekPlan({ workoutDayId: 'p1-a', weekNumber: 3, slot: slot('p1-a-0') })).toEqual(
      {
        groups: [{ sets: 4, reps: 8, rirMin: 2, rirMax: 3 }],
        otherPhase: null,
      },
    );
  });

  it("in a phase's first week, reads the phase before at its last week, from the split of the same name", () => {
    expect(previousWeekPlan({ workoutDayId: 'p2-a', weekNumber: 1, slot: slot('p2-a-0') })).toEqual(
      {
        groups: [{ sets: 4, reps: 6, rirMin: 0, rirMax: 1 }],
        otherPhase: { name: 'Phase 1', orderIndex: 0 },
      },
    );
  });

  it('pairs a repeated exercise by occurrence: the second pulldown with the second', () => {
    expect(
      previousWeekPlan({ workoutDayId: 'p2-a', weekNumber: 1, slot: slot('p2-a-3') })?.groups,
    ).toEqual([{ sets: 4, reps: 12 }]);
  });

  it('with no name to match, a twin holding the same exercises; else the first by order', () => {
    // "Push" plans what "Lower" plans: its bench is the accessory to failure.
    expect(
      previousWeekPlan({ workoutDayId: 'p2-t', weekNumber: 1, slot: slot('p2-t-1') })?.groups,
    ).toEqual([{ sets: 4, reps: 15, toFailure: true }]);
    // "Chest day" matches nothing: the first split planning the bench, "Upper".
    expect(
      previousWeekPlan({ workoutDayId: 'p2-c', weekNumber: 1, slot: slot('p2-c-0') })?.groups,
    ).toEqual([{ sets: 4, reps: 6, rirMin: 0, rirMax: 1 }]);
  });

  it('has nothing for an exercise added today, an unknown slot, or the first week of the plan', () => {
    expect(
      previousWeekPlan({ workoutDayId: 'p2-a', weekNumber: 1, slot: slot('p2-a-0', { at: 1 }) }),
    ).toBeNull();
    expect(
      previousWeekPlan({ workoutDayId: 'p2-a', weekNumber: 1, slot: slot('random') }),
    ).toBeNull();
    expect(
      previousWeekPlan({ workoutDayId: 'p1-a', weekNumber: 1, slot: slot('p1-a-0') }),
    ).toBeNull();
    // A previous phase that never planned the exercise has nothing to compare.
    expect(
      previousWeekPlan({ workoutDayId: 'p2-c', weekNumber: 1, slot: slot('p2-c-1') }),
    ).toBeNull();
  });

  it("reads Foundations' week-1 phase-3 routine as last week, not another phase", () => {
    const F = 'metri-foundations';
    routine('w1', 3, 'Phase 3 — Week 1', { programId: F, weeks: 1 });
    routine('w2', 4, 'Phase 3 — Week 2', { programId: F, weeks: 1 });
    split('w1-a', 'w1', 0, 'Side A', ['bench', 'fly']);
    split('w2-a', 'w2', 1, 'Side A', ['bench', 'fly']);
    config('w1-a-0', 1, 8, { toFailure: true });
    expect(previousWeekPlan({ workoutDayId: 'w2-a', weekNumber: 1, slot: slot('w2-a-0') })).toEqual(
      {
        groups: [{ sets: 4, reps: 8, toFailure: true }],
        otherPhase: null,
      },
    );
  });
});
