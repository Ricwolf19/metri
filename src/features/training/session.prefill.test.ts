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

import { presetPhaseOrders } from './programs';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { previousSessionSets } = await import('./session.repo');

const EXERCISE = 'bench';
const FOUNDATIONS = 'metri-foundations';

const log = (
  id: string,
  status: WorkoutStatus,
  completedAt: number,
  workoutDayId = 'day-a',
  over: { userId?: string; userProgramId?: string } = {},
) =>
  db
    .insert(workoutLogs)
    .values({
      id,
      userId: over.userId ?? 'u1',
      userProgramId: over.userProgramId ?? 'up1',
      workoutDayId,
      weekNumber: 1,
      status,
      startedAt: new Date(completedAt - 3_600_000),
      completedAt: status === 'completed' ? new Date(completedAt) : null,
    })
    .run();

const set = (input: {
  id: string;
  logId: string;
  weightKg: number;
  reps: number;
  setNumber: number;
  isWarmup?: boolean;
  exerciseId?: string;
  createdAt?: number;
}) =>
  db
    .insert(setLogs)
    .values({
      id: input.id,
      workoutLogId: input.logId,
      exerciseId: input.exerciseId ?? EXERCISE,
      setNumber: input.setNumber,
      weightKg: input.weightKg,
      reps: input.reps,
      isWarmup: input.isWarmup ?? false,
      ...(input.createdAt ? { createdAt: new Date(input.createdAt) } : {}),
    })
    .run();

/** A finished session on `dayId` at `at`, one working set of the bench at `kg`. */
const benched = (
  id: string,
  dayId: string,
  at: number,
  kg: number,
  over?: { userId?: string; userProgramId?: string },
) => {
  log(id, 'completed', at, dayId, over);
  set({ id: `${id}-1`, logId: id, weightKg: kg, reps: 8, setNumber: 1 });
};

/** The open session being seeded: the lifter, its enrollment and its split. */
const on = (workoutDayId: string, userProgramId = 'up1') => ({
  userId: 'u1',
  userProgramId,
  workoutDayId,
});

const previous = (workoutDayId: string, userProgramId?: string) =>
  previousSessionSets(on(workoutDayId, userProgramId), [EXERCISE]).get(EXERCISE);

const routine = (
  id: string,
  orderIndex: number,
  name: string,
  { programId = 'prog', userProgramId = 'up1' } = {},
) =>
  db
    .insert(routines)
    .values({ id, programId, name, orderIndex, durationWeeks: 4, userProgramId })
    .run();

/** A split of `routineId` planning `exerciseIds`, in that order. */
const split = (id: string, routineId: string, exerciseIds: string[], name = '') => {
  db.insert(workoutDays).values({ id, routineId, name, orderIndex: 0 }).run();
  exerciseIds.forEach((exerciseId, orderIndex) =>
    db
      .insert(workoutDayExercises)
      .values({ id: `${id}-${orderIndex}`, workoutDayId: id, exerciseId, orderIndex })
      .run(),
  );
};

const reset = () => {
  for (const t of [
    setLogs,
    workoutLogs,
    workoutDayExercises,
    workoutDays,
    routines,
    exercises,
    users,
  ])
    db.delete(t).run();
  db.insert(users)
    .values([
      { id: 'u1', email: null, authKind: 'local' },
      { id: 'u2', email: null, authKind: 'local' },
    ])
    .run();
  db.insert(exercises)
    .values(
      ['bench', 'squat', 'row', 'curl', 'fly', 'deadlift'].map((id) => ({
        id,
        name: id,
        category: 'chest' as const,
        primaryMuscles: [],
      })),
    )
    .run();
};

describe('previousSessionSets', () => {
  beforeEach(reset);

  it('returns nothing with no history', () => {
    expect(previousSessionSets(on('day-a'), [EXERCISE]).size).toBe(0);
  });

  it('with no plan to place it in, picks the newest completed session, whatever split', () => {
    log('old', 'completed', 1_000, 'day-a');
    log('new', 'completed', 2_000, 'day-b');
    set({ id: 's1', logId: 'old', weightKg: 100, reps: 5, setNumber: 1 });
    set({ id: 's2', logId: 'new', weightKg: 80, reps: 10, setNumber: 1 });
    set({ id: 's3', logId: 'new', weightKg: 75, reps: 12, setNumber: 2 });

    const found = previous('day-a');
    expect(found?.logId).toBe('new');
    expect(found?.finishedAt.getTime()).toBe(2_000);
    expect(found?.sets.map((s) => [s.weightKg, s.reps])).toEqual([
      [80, 10],
      [75, 12],
    ]);
  });

  it('ignores the open session, however recent, and leaves warm-ups out of the ordinals', () => {
    log('done', 'completed', 1_000);
    log('open', 'in_progress', 2_000);
    set({ id: 'w', logId: 'done', weightKg: 40, reps: 8, setNumber: 1, isWarmup: true });
    set({ id: 's1', logId: 'done', weightKg: 80, reps: 10, setNumber: 2 });
    set({ id: 's2', logId: 'done', weightKg: 77.5, reps: 9, setNumber: 3 });
    set({ id: 's3', logId: 'open', weightKg: 90, reps: 8, setNumber: 1 });

    const found = previous('day-a');
    expect(found?.logId).toBe('done');
    // Set "1" of the previous session is the first WORKING set.
    expect(found?.sets.map((s) => s.weightKg)).toEqual([80, 77.5]);
  });

  it('stays on the exercise each entry is for', () => {
    log('l', 'completed', 1_000);
    log('l2', 'completed', 2_000);
    set({ id: 's1', logId: 'l', weightKg: 80, reps: 10, setNumber: 1 });
    set({ id: 's2', logId: 'l2', weightKg: 140, reps: 5, setNumber: 1, exerciseId: 'squat' });

    const found = previousSessionSets(on('day-a'), [EXERCISE, 'squat', 'row']);
    expect(found.get(EXERCISE)?.logId).toBe('l');
    expect(found.get('squat')?.sets[0]).toMatchObject({ weightKg: 140, reps: 5 });
    expect(found.has('row')).toBe(false);
  });

  it("reads only the lifter's own history: another account's newer session never seeds", () => {
    benched('mine', 'day-a', 1_000, 80);
    // Sync can hold another account's rows; this one is newer and heavier.
    benched('theirs', 'day-a', 2_000, 200, { userId: 'u2', userProgramId: 'up9' });

    expect(previous('day-a')?.logId).toBe('mine');
  });
});

describe('previousSessionSets in a plan of several phases', () => {
  beforeEach(() => {
    reset();
    routine('p1', 0, 'Base');
    routine('p2', 1, '');
    split('a', 'p1', ['bench', 'squat']);
    split('b', 'p1', ['bench', 'row']);
    // A's twin: the same exercises in another order (one session on two days).
    split('c', 'p1', ['squat', 'bench']);
    split('d', 'p1', ['bench', 'deadlift']);
    split('e', 'p2', ['bench', 'curl']);
    // Another enrollment's plan.
    routine('o1', 0, 'Strength block', { programId: 'other', userProgramId: 'up2' });
    split('x', 'o1', ['bench']);
  });

  it("prefers the split's own last run over a newer session of another split", () => {
    benched('a-1', 'a', 1_000, 80);
    benched('b-1', 'b', 2_000, 70);
    // Not the lifter's: never a candidate, however close to the split.
    benched('a-them', 'a', 3_000, 200, { userId: 'u2' });

    const found = previous('a');
    expect(found?.logId).toBe('a-1');
    expect(found?.otherPhase).toBeNull();
  });

  it('counts a split holding exactly the same exercises as the same split, newest first', () => {
    benched('c-1', 'c', 1_000, 80);
    benched('a-1', 'a', 2_000, 82.5);
    benched('b-1', 'b', 3_000, 70);

    // Neither C nor A has run since: the newest of the twins, not B's newer bench.
    expect(previous('c')?.logId).toBe('a-1');
    expect(previous('a')?.logId).toBe('a-1');
  });

  it('falls back to any split of the phase', () => {
    benched('a-1', 'a', 1_000, 80);
    benched('b-1', 'b', 2_000, 70);

    // D shares only the bench with them: no twin, so the phase's newest.
    const found = previous('d');
    expect(found?.logId).toBe('b-1');
    expect(found?.otherPhase).toBeNull();
  });

  it("the phase's own numbers win over newer ones from anywhere else", () => {
    benched('a-1', 'a', 1_000, 80);
    benched('x-1', 'x', 5_000, 100, { userProgramId: 'up2' });

    expect(previous('a')?.logId).toBe('a-1');
    expect(previous('d')?.logId).toBe('a-1');
  });

  it("a phase's first week reads the phase before it, and names that phase", () => {
    benched('a-1', 'a', 1_000, 80);

    const found = previous('e');
    expect(found?.logId).toBe('a-1');
    expect(found?.otherPhase).toEqual({ name: 'Base', orderIndex: 0 });
    expect(found?.otherProgram).toBe(false);
  });

  it('names the phase as stored, the unnamed one included', () => {
    benched('e-1', 'e', 1_000, 80);
    // An unnamed phase: the label falls back on its slot (`routineDisplayName`).
    expect(previous('a')?.otherPhase).toEqual({ name: '', orderIndex: 1 });
  });

  // Another plan's "Strength block" (or its "Phase 3") read as this plan's own phase.
  it('from another enrollment says another program and names none of its phases', () => {
    // Nothing in this plan has run the bench: the newest anywhere is another plan's.
    benched('x-1', 'x', 1_000, 100, { userProgramId: 'up2' });

    expect(previous('e')).toMatchObject({ logId: 'x-1', otherProgram: true, otherPhase: null });
  });

  it('a session whose split is gone reads anywhere, naming where it found the sets', () => {
    benched('a-1', 'a', 1_000, 80);
    benched('b-1', 'b', 2_000, 70);

    const found = previous('deleted-day');
    expect(found?.logId).toBe('b-1');
    expect(found?.otherPhase).toEqual({ name: 'Base', orderIndex: 0 });
  });
});

describe('previousSessionSets in a single-phase plan', () => {
  beforeEach(() => {
    reset();
    routine('s1', 0, 'Only phase', { userProgramId: 'solo' });
    split('sa', 's1', ['bench', 'squat']);
    split('sb', 's1', ['bench', 'row']);
    routine('o1', 0, 'Strength block', { programId: 'other', userProgramId: 'up2' });
    split('x', 'o1', ['bench']);
  });

  it('reads the newest anywhere: there is no other phase to tell apart', () => {
    benched('sa-1', 'sa', 1_000, 80, { userProgramId: 'solo' });
    benched('sb-1', 'sb', 2_000, 70, { userProgramId: 'solo' });

    const found = previous('sa', 'solo');
    expect(found?.logId).toBe('sb-1');
    expect(found).toMatchObject({ otherProgram: false, otherPhase: null });

    benched('x-1', 'x', 3_000, 100, { userProgramId: 'up2' });
    // Newer, from another plan: said to be another program's, its phase unnamed.
    expect(previous('sa', 'solo')).toMatchObject({
      logId: 'x-1',
      otherProgram: true,
      otherPhase: null,
    });
  });

  it('an earlier run of the same plan is another program too', () => {
    // The lifter finished this plan once and enrolled again: a new copy, a new id.
    routine('s0', 0, 'Only phase', { userProgramId: 'solo-before' });
    split('sa0', 's0', ['bench', 'squat']);
    benched('sa0-1', 'sa0', 1_000, 80, { userProgramId: 'solo-before' });

    expect(previous('sa', 'solo')).toMatchObject({
      logId: 'sa0-1',
      otherProgram: true,
      otherPhase: null,
    });
  });
});

describe("previousSessionSets across Foundations' phase 3, four weekly routines", () => {
  const ENROLLED = 'up-f';
  const phase = (id: string, orderIndex: number, name: string) =>
    routine(id, orderIndex, name, { programId: FOUNDATIONS, userProgramId: ENROLLED });

  beforeEach(() => {
    reset();
    phase('f1', 1, 'Phase 1 — Full Body');
    phase('f2', 2, 'Phase 2 — Sides A/B/C');
    phase('w1', 3, 'Phase 3 — Week 1 (A·B·A)');
    phase('w2', 4, 'Phase 3 — Week 2 (B·A·B)');
    phase('w3', 5, 'Phase 3 — Week 3 (A·B·A)');
    phase('w4', 6, 'Phase 3 — Week 4 (B·A·B)');
    split('f2-a', 'f2', ['bench', 'squat', 'row'], 'Side A');
    split('w1-a', 'w1', ['bench', 'fly'], 'Side A');
    split('w1-b', 'w1', ['squat', 'curl'], 'Side B');
    split('w1-a2', 'w1', ['bench', 'fly'], 'Side A (2nd)');
    split('w2-b', 'w2', ['squat', 'curl'], 'Side B');
    split('w2-a', 'w2', ['bench', 'fly'], 'Side A');
    split('w2-b2', 'w2', ['squat', 'curl'], 'Side B (2nd)');
    // The lifter's other plan, trained more recently than any of it.
    routine('o1', 0, 'Strength block', { programId: 'other', userProgramId: 'up2' });
    split('x', 'o1', ['bench']);
  });

  it('is one phase: the order its copy keeps is what ties the weeks together', () => {
    expect(presetPhaseOrders(FOUNDATIONS, 4)).toEqual([3, 4, 5, 6]);
    // Every layout phase 3 shipped sits there: r3 (order 3), r3a/r3b (3, 4).
    expect(presetPhaseOrders(FOUNDATIONS, 3)).toEqual([3, 4, 5, 6]);
    expect(presetPhaseOrders(FOUNDATIONS, 2)).toBeNull();
    expect(presetPhaseOrders('metri-progression', 3)).toBeNull();
    expect(presetPhaseOrders('prog', 3)).toBeNull();
  });

  it("week 2's Side A reads week 1's latest Side A, as this phase's own", () => {
    benched('f2-a-1', 'f2-a', 1_000, 70, { userProgramId: ENROLLED });
    benched('w1-a-1', 'w1-a', 2_000, 60, { userProgramId: ENROLLED });
    log('w1-b-1', 'completed', 3_000, 'w1-b', { userProgramId: ENROLLED });
    benched('w1-a2-1', 'w1-a2', 4_000, 62.5, { userProgramId: ENROLLED });
    // A bench added for the day to week 2's Side B: newer, in the phase, not Side A.
    benched('w2-b-1', 'w2-b', 4_500, 50, { userProgramId: ENROLLED });
    benched('x-1', 'x', 5_000, 100, { userProgramId: 'up2' });

    const found = previous('w2-a', ENROLLED);
    // "Side A (2nd)" repeats Side A: the newest of the two, same phase, no label.
    expect(found?.logId).toBe('w1-a2-1');
    expect(found?.sets[0].weightKg).toBe(62.5);
    expect(found?.otherPhase).toBeNull();
  });

  it("the phase's first week reads phase 2, and names it", () => {
    benched('f2-a-1', 'f2-a', 1_000, 70, { userProgramId: ENROLLED });

    const found = previous('w1-a', ENROLLED);
    expect(found?.logId).toBe('f2-a-1');
    expect(found?.otherPhase).toEqual({ name: 'Phase 2 — Sides A/B/C', orderIndex: 2 });
  });
});
