import { describe, expect, it } from 'vitest';

import type { ScheduledDay } from '@/features/training/schedule';

import { nextTraining } from './next-training';

const day = (id: string, orderIndex: number, weekday: number | null = null): ScheduledDay => ({
  id,
  routineId: 'r1',
  name: id,
  orderIndex,
  weekday,
  startMinute: null,
});

const DAYS = [day('b', 1, 4), day('a', 0, 2), day('c', 2, 6)];
const base = {
  loaded: true,
  openWorkout: null,
  enrolled: true,
  days: DAYS,
  resolved: new Set<string>(),
};

describe("Home's next training", () => {
  it('offers the first split in order without a session this week', () => {
    expect(nextTraining(base)).toEqual({ kind: 'next', day: DAYS[1] });
    expect(nextTraining({ ...base, resolved: new Set(['a']) })).toEqual({
      kind: 'next',
      day: DAYS[0],
    });
  });

  // Splits unlock in order: a split whose weekday passed is still the one up next.
  it('carries a missed split over rather than skipping to the weekday', () => {
    expect(nextTraining({ ...base, resolved: new Set(['b']) })).toEqual({
      kind: 'next',
      day: DAYS[1],
    });
  });

  // Owner's request, 2026-12-03: a split trained out of order on the Train tab is a swap.
  it('after a swap, offers the split it jumped, then the rest in order', () => {
    expect(nextTraining({ ...base, resolved: new Set(['c']) })).toEqual({
      kind: 'next',
      day: DAYS[1],
    });
    expect(nextTraining({ ...base, resolved: new Set(['c', 'a']) })).toEqual({
      kind: 'next',
      day: DAYS[0],
    });
  });

  it('says the week is done once every split has its session', () => {
    expect(nextTraining({ ...base, resolved: new Set(['a', 'b', 'c']) })).toEqual({
      kind: 'weekDone',
    });
  });

  it('offers to continue a session under way before anything else, naming its split', () => {
    const open = { id: 'w1', workoutDayId: 'c' };
    expect(nextTraining({ ...base, openWorkout: open })).toEqual({
      kind: 'open',
      workoutId: 'w1',
      day: DAYS[2],
    });
    // Before the program has loaded, and on a split of another phase, it still continues.
    expect(
      nextTraining({ ...base, loaded: false, openWorkout: { id: 'w2', workoutDayId: 'zz' } }),
    ).toEqual({ kind: 'open', workoutId: 'w2', day: null });
  });

  // Until the enrollment answers, "no program" would flash an invitation at a lifter who has one.
  it('waits for the program before saying there is none', () => {
    expect(nextTraining({ ...base, loaded: false })).toEqual({ kind: 'loading' });
    expect(nextTraining({ ...base, enrolled: false, days: [] })).toEqual({ kind: 'none' });
  });
});
