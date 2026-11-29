import { beforeEach, describe, expect, it, vi } from 'vitest';

import { exercises, setLogs, users, workoutLogs, type WorkoutStatus } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

import type { MuscleIndex } from './muscle-load';
import { SUGGESTION_LOOKBACK_DAYS } from './set-suggestion';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { ratedSessionsOf, suggestionHistory } = await import('./strength.repo');
const { muscleIndex } = await import('./stats.repo');

const DAY = 86_400_000;
const NOW = new Date(2026, 10, 24, 18).getTime();

const log = (
  id: string,
  daysAgo: number,
  over: { status?: WorkoutStatus; userId?: string; startedAt?: number } = {},
) =>
  db
    .insert(workoutLogs)
    .values({
      id,
      userId: over.userId ?? 'u1',
      userProgramId: 'up1',
      workoutDayId: 'day',
      weekNumber: 1,
      status: over.status ?? 'completed',
      startedAt: new Date(over.startedAt ?? NOW - daysAgo * DAY),
      completedAt: new Date((over.startedAt ?? NOW - daysAgo * DAY) + 3_600_000),
    })
    .run();

let n = 0;
const set = (
  logId: string,
  exerciseId: string,
  weightKg: number,
  reps: number,
  at: number,
  over: { isWarmup?: boolean; rir?: number; setNumber?: number } = {},
) =>
  db
    .insert(setLogs)
    .values({
      id: `s${++n}`,
      workoutLogId: logId,
      exerciseId,
      setNumber: over.setNumber ?? 1,
      weightKg,
      reps,
      rir: over.rir ?? null,
      isWarmup: over.isWarmup ?? false,
      createdAt: new Date(at),
    })
    .run();

describe('ratedSessionsOf', () => {
  beforeEach(() => {
    for (const t of [setLogs, workoutLogs, exercises, users]) db.delete(t).run();
    db.insert(users)
      .values([
        { id: 'u1', email: null, authKind: 'local' },
        { id: 'u2', email: null, authKind: 'local' },
      ])
      .run();
  });

  it("is the owner's completed history, oldest first, its working sets rated in order", () => {
    log('a', 14);
    set('a', 'bench', 40, 10, NOW - 14 * DAY, { isWarmup: true });
    set('a', 'bench', 100, 5, NOW - 14 * DAY + 1, { rir: 2, setNumber: 2 });
    set('a', 'bench', 95, 6, NOW - 14 * DAY + 2, { setNumber: 3 });
    log('b', 7);
    set('b', 'bench', 102.5, 5, NOW - 7 * DAY);
    // Another lifter, an open session and an abandoned one: in nobody's history.
    log('theirs', 3, { userId: 'u2' });
    set('theirs', 'bench', 200, 5, NOW - 3 * DAY);
    log('open', 1, { status: 'in_progress' });
    set('open', 'bench', 150, 5, NOW - DAY);
    log('gone', 2, { status: 'abandoned' });
    set('gone', 'bench', 150, 5, NOW - 2 * DAY);

    const sessions = ratedSessionsOf('u1', 'bench');
    expect(sessions.map((s) => s.logId)).toEqual(['a', 'b']);
    expect(sessions[0].sets.map((s) => [s.weightKg, s.ordinal, s.rir, s.logged])).toEqual([
      [100, 0, 2, true],
      [95, 1, 0, false],
    ]);
  });

  it('a reopened session is in progress: out of history until it is finished again', () => {
    log('done', 7);
    set('done', 'bench', 100, 5, NOW - 7 * DAY);
    db.insert(workoutLogs)
      .values({
        id: 'reopened',
        userId: 'u1',
        userProgramId: 'up1',
        workoutDayId: 'day',
        weekNumber: 1,
        status: 'in_progress',
        startedAt: new Date(NOW - DAY),
        completedAt: new Date(NOW - DAY + 3_600_000),
      })
      .run();
    set('reopened', 'bench', 120, 5, NOW - DAY);
    expect(ratedSessionsOf('u1', 'bench').map((s) => s.logId)).toEqual(['done']);
  });

  it('keeps the sessions before one, equal starts told apart by id, and from a date', () => {
    const at = NOW - 7 * DAY;
    for (const id of ['x1', 'x3', 'x2']) {
      log(id, 0, { startedAt: at });
      set(id, 'bench', 100, 5, at);
    }
    log('early', 30);
    set('early', 'bench', 90, 5, NOW - 30 * DAY);
    expect(ratedSessionsOf('u1', 'bench').map((s) => s.logId)).toEqual(['early', 'x1', 'x2', 'x3']);
    expect(
      ratedSessionsOf('u1', 'bench', { before: { id: 'x2', startedAt: new Date(at) } }).map(
        (s) => s.logId,
      ),
    ).toEqual(['early', 'x1']);
    expect(
      ratedSessionsOf('u1', 'bench', { since: new Date(NOW - 10 * DAY) }).map((s) => s.logId),
    ).toEqual(['x1', 'x2', 'x3']);
  });
});

describe('suggestionHistory', () => {
  beforeEach(() => {
    for (const t of [setLogs, workoutLogs, exercises, users]) db.delete(t).run();
    db.insert(users).values({ id: 'u1', email: null, authKind: 'local' }).run();
    db.insert(exercises)
      .values([
        { id: 'bench', name: 'Bench', category: 'chest', primaryMuscles: ['chest'] },
        { id: 'incline', name: 'Incline', category: 'chest', primaryMuscles: ['upper_chest'] },
        {
          id: 'pushdown',
          name: 'Pushdown',
          category: 'arms',
          primaryMuscles: ['triceps'],
        },
      ])
      .run();
    db.update(exercises)
      .set({ secondaryMuscles: ['triceps'] })
      .run();
  });

  it('reads the lookback newest first, each session with the work done before the exercise', () => {
    log('recent', 7);
    set('recent', 'incline', 60, 8, NOW - 7 * DAY);
    set('recent', 'incline', 60, 8, NOW - 7 * DAY + 1);
    set('recent', 'bench', 100, 5, NOW - 7 * DAY + 2);
    log('older', 30);
    set('older', 'pushdown', 30, 12, NOW - 30 * DAY);
    set('older', 'bench', 95, 5, NOW - 30 * DAY + 1);
    // Past the 112-day lookback: only "Last time", never read.
    log('ancient', 200);
    set('ancient', 'bench', 80, 5, NOW - 200 * DAY);

    const history = suggestionHistory('u1', 'bench', new Date(NOW), muscleIndex());
    expect(history.sessions.map((s) => [s.logId, s.prior])).toEqual([
      // Two incline sets share the chest: 2. A pushdown only hits the bench's triceps: ½.
      ['recent', 2],
      ['older', 0.5],
    ]);
    expect(history.lastEver).toMatchObject({ set: { weightKg: 100, reps: 5 } });
  });

  it('with only old history, hands "Last time" its newest session and nothing to read', () => {
    log('ancient', 200);
    set('ancient', 'bench', 80, 6, NOW - 200 * DAY);
    const history = suggestionHistory('u1', 'bench', new Date(NOW), muscleIndex());
    expect(history.sessions).toEqual([]);
    expect(history.lastEver).toMatchObject({ set: { weightKg: 80, reps: 6 } });
    expect(suggestionHistory('u1', 'squat', new Date(NOW), muscleIndex())).toEqual({
      sessions: [],
      lastEver: null,
    });
  });

  it('never reads the session it is for, nor anything after it', () => {
    log('today', 0);
    set('today', 'bench', 110, 5, NOW + 1);
    expect(suggestionHistory('u1', 'bench', new Date(NOW), muscleIndex()).lastEver).toBeNull();
  });

  it('reads the lookback to its first millisecond and nothing older', () => {
    const edge = NOW - SUGGESTION_LOOKBACK_DAYS * DAY;
    log('edge', 0, { startedAt: edge });
    set('edge', 'bench', 90, 5, edge);
    log('past', 0, { startedAt: edge - 1 });
    set('past', 'bench', 95, 5, edge - 1);

    const history = suggestionHistory('u1', 'bench', new Date(NOW), muscleIndex());
    expect(history.sessions.map((s) => s.logId)).toEqual(['edge']);
    // The lookback holds the newest session: "Last time" is its first set.
    expect(history.lastEver).toMatchObject({ at: edge + 3_600_000, set: { weightKg: 90 } });
  });

  it('past the lookback, "Last time" is the newest session by start, then id, at its set 1', () => {
    const old = NOW - 200 * DAY;
    // Two sessions started together (a sync, an import): the greater id is the
    // newer one, as records read them.
    log('old-a', 0, { startedAt: old });
    set('old-a', 'bench', 70, 5, old);
    log('old-b', 0, { startedAt: old });
    // Set 2 was written first: the first set is set 1, not the first row.
    set('old-b', 'bench', 85, 5, old + 2, { setNumber: 2 });
    set('old-b', 'bench', 80, 6, old + 1, { setNumber: 1, rir: 2 });
    log('older', 300);
    set('older', 'bench', 60, 5, NOW - 300 * DAY);

    const history = suggestionHistory('u1', 'bench', new Date(NOW), muscleIndex());
    expect(history.sessions).toEqual([]);
    expect(history.lastEver).toEqual({
      at: old + 3_600_000,
      set: expect.objectContaining({ weightKg: 80, reps: 6, rir: 2, logged: true, ordinal: 0 }),
    });
  });

  it("counts the work before the exercise against the caller's index", () => {
    log('recent', 7);
    set('recent', 'incline', 60, 8, NOW - 7 * DAY);
    set('recent', 'bench', 100, 5, NOW - 7 * DAY + 1);
    const prior = (muscles: MuscleIndex) =>
      suggestionHistory('u1', 'bench', new Date(NOW), muscles).sessions[0].prior;

    // The incline shares the chest with the bench…
    expect(prior(muscleIndex())).toBe(1);
    // …unless the index handed in says nothing of it: the read never builds its own.
    expect(prior(new Map([...muscleIndex()].filter(([id]) => id !== 'incline')))).toBe(0);
  });
});
