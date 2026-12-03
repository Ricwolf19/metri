import { eq } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  appMeta,
  routines,
  setLogs,
  trainingDays,
  userPrograms,
  users,
  workoutDays,
  workoutLogs,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { completedDaysQuery, finishWorkout, startWorkout } = await import('./session.repo');
const { reconcileAutoAdherence } = await import('./auto-adherence.repo');
const { nextPendingSplit } = await import('./schedule');

/**
 * Training a split of the week before the one up next — the owner's request of
 * 2026-12-03 — end to end through the repos: a swap, never a skip.
 */

const U = 'u1';
const UP = 'up1';

/** Three splits on Monday, Wednesday and Friday (expo 2, 4, 6), enrolled on Monday 2026-11-02. */
const seed = () => {
  db.insert(users).values({ id: U, email: null, authKind: 'local' }).run();
  db.insert(routines)
    .values({
      id: 'r',
      programId: 'p',
      name: '',
      orderIndex: 0,
      durationWeeks: 2,
      userProgramId: UP,
    })
    .run();
  db.insert(workoutDays)
    .values([
      { id: 'a', routineId: 'r', name: 'A', orderIndex: 0, weekday: 2, userProgramId: UP },
      { id: 'b', routineId: 'r', name: 'B', orderIndex: 1, weekday: 4, userProgramId: UP },
      { id: 'c', routineId: 'r', name: 'C', orderIndex: 2, weekday: 6, userProgramId: UP },
    ])
    .run();
  db.insert(userPrograms)
    .values({
      id: UP,
      userId: U,
      programId: 'p',
      status: 'active',
      currentRoutineId: 'r',
      currentWeek: 1,
      trainingWeekdays: [2, 4, 6],
      startedAt: new Date(2026, 10, 2, 8),
    })
    .run();
};

const days = () => db.select().from(workoutDays).all();
const resolved = (week: number) =>
  new Set(
    completedDaysQuery(UP, week)
      .all()
      .map((r) => r.dayId),
  );
const week = () =>
  db.select().from(userPrograms).where(eq(userPrograms.id, UP)).all()[0].currentWeek;
const mark = (date: string) =>
  db.select().from(trainingDays).where(eq(trainingDays.date, date)).all()[0] ?? null;

/** Train `dayId` on 2026-11-`day`, from 18:00 to 19:00. */
const train = (day: number, dayId: string) => {
  vi.setSystemTime(new Date(2026, 10, day, 18));
  const log = startWorkout(U, UP, dayId, week());
  vi.setSystemTime(new Date(2026, 10, day, 19));
  finishWorkout(log.id);
};

describe('training a split out of order', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    for (const t of [setLogs, workoutLogs, trainingDays, workoutDays, routines, userPrograms])
      db.delete(t).run();
    db.delete(appMeta).run();
    db.delete(users).run();
    seed();
  });
  afterEach(() => vi.useRealTimers());

  it('counts for its own split, and the one it jumped stays up next', () => {
    // Monday: the machines for A are taken, B goes first.
    train(2, 'b');
    expect(resolved(1)).toEqual(new Set(['b']));
    expect(nextPendingSplit(days(), resolved(1))?.id).toBe('a');
    // The day reads trained, with the split it really was.
    expect(mark('2026-11-02')).toMatchObject({ status: 'trained', workoutDayId: 'b' });
    // The week is not done: the plan stays on week 1.
    expect(week()).toBe(1);
  });

  it('the week completes, and moves on, once every split is trained in any order', () => {
    train(2, 'b');
    train(4, 'a');
    expect(nextPendingSplit(days(), resolved(1))?.id).toBe('c');
    expect(week()).toBe(1);
    train(6, 'c');
    expect(week()).toBe(2);
    expect(nextPendingSplit(days(), resolved(2))?.id).toBe('a');
  });

  it('a swap marks no day missed when every planned day was trained', () => {
    train(2, 'b');
    train(4, 'a');
    train(6, 'c');
    reconcileAutoAdherence(U, '2026-11-09');
    expect(
      db
        .select()
        .from(trainingDays)
        .all()
        .map((d) => d.status),
    ).toEqual(['trained', 'trained', 'trained']);
  });

  it('nor when the jumped split was trained the next, unplanned day', () => {
    // Monday B, Tuesday (unplanned) A, Wednesday C: the week's splits are done
    // by Wednesday, and Friday has nothing left to train.
    train(2, 'b');
    train(3, 'a');
    train(4, 'c');
    reconcileAutoAdherence(U, '2026-11-08');
    expect(mark('2026-11-06')).toMatchObject({ status: 'rest', skipReason: 'moved' });
  });
});
