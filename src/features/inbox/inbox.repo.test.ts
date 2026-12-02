import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  bodyGoals,
  bodyMetrics,
  exercises,
  foodLogs,
  programs,
  routines,
  setLogs,
  userPrograms,
  users,
  workoutDayExercises,
  workoutDays,
  workoutLogs,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { inboxInputs } = await import('./inbox.repo');
const { inboxMessages } = await import('./rules');

const U = 'u1';
const UP = 'up1';
/** A Wednesday. */
const TODAY = '2026-12-02';

/** Local 18:00 of a November or December 2026 day. */
const on = (month: 11 | 12, day: number) => new Date(2026, month - 1, day, 18);

/**
 * Enrolled 2026-10-01 on Mon / Wed / Fri, in its SECOND phase (bench and
 * squat; the first planned curls). Last trained Friday 2026-11-27, last weighed
 * 2026-11-20, a cut running since October.
 */
const seed = (status: 'active' | 'paused' = 'active') => {
  db.insert(users).values({ id: U, email: null, authKind: 'local' }).run();
  db.insert(exercises)
    .values([
      { id: 'bench', name: 'Bench', category: 'chest', primaryMuscles: ['chest'] },
      { id: 'squat', name: 'Squat', category: 'legs', primaryMuscles: ['quads', 'glutes'] },
      { id: 'curl', name: 'Curl', category: 'arms', primaryMuscles: ['biceps'] },
    ])
    .run();
  db.insert(programs).values({ id: 'prog', name: 'P', isCustom: true, userId: U }).run();
  db.insert(routines)
    .values([
      { id: 'r1', programId: 'prog', name: '1', orderIndex: 0, userProgramId: UP },
      { id: 'r2', programId: 'prog', name: '2', orderIndex: 1, userProgramId: UP },
    ])
    .run();
  db.insert(workoutDays)
    .values([
      { id: 'd1', routineId: 'r1', name: 'A', weekday: 2, userProgramId: UP },
      { id: 'd2', routineId: 'r2', name: 'B', weekday: 2, userProgramId: UP },
      { id: 'd3', routineId: 'r2', name: 'C', weekday: 4, userProgramId: UP },
    ])
    .run();
  db.insert(workoutDayExercises)
    .values([
      { id: 's1', workoutDayId: 'd1', exerciseId: 'curl', orderIndex: 0 },
      { id: 's2', workoutDayId: 'd2', exerciseId: 'bench', orderIndex: 0 },
      { id: 's3', workoutDayId: 'd3', exerciseId: 'bench', orderIndex: 0 },
      { id: 's4', workoutDayId: 'd3', exerciseId: 'squat', orderIndex: 1 },
    ])
    .run();
  db.insert(userPrograms)
    .values({
      id: UP,
      userId: U,
      programId: 'prog',
      status,
      startedAt: new Date(2026, 9, 1, 9),
      currentRoutineId: 'r2',
      trainingWeekdays: [2, 4, 6],
    })
    .run();
  const log = (id: string, userId: string, state: 'completed' | 'in_progress', at: Date) =>
    ({
      id,
      userId,
      userProgramId: UP,
      workoutDayId: 'd2',
      weekNumber: 1,
      status: state,
      startedAt: at,
      completedAt: state === 'completed' ? at : null,
    }) as const;
  db.insert(workoutLogs)
    .values([
      log('done', U, 'completed', on(11, 27)),
      log('early', U, 'completed', on(11, 10)),
      // Open today, and someone else's: neither is the lifter's last session.
      log('open', U, 'in_progress', on(12, 2)),
      log('theirs', 'u2', 'completed', on(12, 1)),
    ])
    .run();
  const set = (id: string, workoutLogId: string, at: Date, isWarmup = false) => ({
    id,
    workoutLogId,
    exerciseId: 'bench',
    setNumber: 1,
    weightKg: 60,
    reps: 8,
    isWarmup,
    createdAt: at,
  });
  db.insert(setLogs)
    .values([
      set('w', 'done', on(11, 27), true),
      set('a', 'done', on(11, 27)),
      set('b', 'done', on(11, 27)),
      // Before the two weeks the rules read.
      set('c', 'early', on(11, 10)),
    ])
    .run();
  db.insert(bodyMetrics)
    .values([
      { id: 'm1', userId: U, date: '2026-11-20', weightKg: 80 },
      // A tape-only day is no weigh-in.
      { id: 'm2', userId: U, date: '2026-11-28', weightKg: null, bodyFatPct: 18 },
    ])
    .run();
  db.insert(bodyGoals)
    .values({
      id: 'g',
      userId: U,
      phase: 'cut',
      startDate: '2026-10-05',
      startWeightKg: 82,
      rateKgPerWeek: 0.5,
      durationWeeks: 12,
      checkinWeekday: 2,
      targetKcal: 2100,
      proteinG: 160,
      fatG: 70,
      carbsG: 200,
    })
    .run();
  const meal = (id: string, date: string) => ({
    id,
    userId: U,
    date,
    meal: 'lunch' as const,
    name: 'Rice',
    kcal: 500,
    proteinG: 10,
    carbsG: 100,
    fatG: 2,
    fiberG: 1,
  });
  db.insert(foodLogs)
    .values([meal('f0', '2026-11-24'), meal('f1', '2026-11-25'), meal('f2', TODAY)])
    .run();
};

describe('inboxInputs', () => {
  beforeEach(() => {
    for (const t of [
      foodLogs,
      bodyGoals,
      bodyMetrics,
      setLogs,
      workoutLogs,
      userPrograms,
      workoutDayExercises,
      workoutDays,
      routines,
      programs,
      exercises,
      users,
    ]) {
      db.delete(t).run();
    }
  });

  it('reads what the rules need, and only that', () => {
    seed();
    const inputs = inboxInputs(U, TODAY);
    expect(inputs.program).toEqual({
      startedOn: '2026-10-01',
      weekdays: [2, 4, 6],
      exerciseIds: expect.arrayContaining(['bench', 'squat']),
    });
    // The current phase's exercises, each once — never the first phase's curl.
    expect(inputs.program?.exerciseIds).toHaveLength(2);
    expect(inputs.lastSessionOn).toBe('2026-11-27');
    expect(inputs.sets).toHaveLength(2);
    expect(inputs.phase).toEqual({ startDate: '2026-10-05', targetKcal: 2100, proteinG: 160 });
    expect(inputs.food.map((f) => f.date)).toEqual(['2026-11-25']);
    expect(inputs.lastWeighInOn).toBe('2026-11-20');
    expect(inputs.index.get('squat')?.primary).toEqual(['quads', 'glutes']);
  });

  it('asks nothing of a paused program', () => {
    seed('paused');
    expect(inboxInputs(U, TODAY).program).toBeNull();
  });

  it('feeds the rules end to end', () => {
    seed();
    expect(inboxMessages(inboxInputs(U, TODAY)).map((m) => m.id)).toEqual([
      'not-training:2026-11-30',
      'weigh-in:2026-11-30',
      'volume-none:2026-11-30',
      'roadmap',
      'quiz',
    ]);
  });
});
