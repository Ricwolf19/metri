import { describe, expect, it } from 'vitest';

import { foodStreak, weekStrip } from './streak';

// Wednesday 2 December 2026.
const TODAY = '2026-12-02';

describe('foodStreak', () => {
  it('counts the days in a row ending today', () => {
    const logged = new Set(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
    expect(foodStreak(logged, TODAY)).toBe(4);
  });

  it('keeps a streak going through today until the day is over', () => {
    const logged = new Set(['2026-11-30', '2026-12-01']);
    expect(foodStreak(logged, TODAY)).toBe(2);
  });

  it('stops at the first day without food, and is 0 with neither today nor yesterday', () => {
    expect(foodStreak(new Set(['2026-11-28', '2026-11-30', '2026-12-01']), TODAY)).toBe(2);
    expect(foodStreak(new Set(['2026-11-29', '2026-11-30']), TODAY)).toBe(0);
    expect(foodStreak(new Set(), TODAY)).toBe(0);
  });

  it('never counts a day copied ahead: it has not been eaten', () => {
    expect(foodStreak(new Set(['2026-12-02', '2026-12-03']), TODAY)).toBe(1);
  });

  it('runs across a month and a year', () => {
    const logged = new Set(['2026-12-31', '2027-01-01', '2027-01-02']);
    expect(foodStreak(logged, '2027-01-02')).toBe(3);
  });
});

describe('weekStrip', () => {
  it('lays the week out Monday first, the logged days marked, the rest not yet', () => {
    const logged = new Set(['2026-11-30', '2026-12-02', '2026-12-04']);
    expect(weekStrip(logged, TODAY)).toEqual([
      { date: '2026-11-30', weekday: 2, logged: true, isToday: false, future: false },
      { date: '2026-12-01', weekday: 3, logged: false, isToday: false, future: false },
      { date: '2026-12-02', weekday: 4, logged: true, isToday: true, future: false },
      // A day copied ahead is not logged yet: it is still to come.
      { date: '2026-12-03', weekday: 5, logged: false, isToday: false, future: true },
      { date: '2026-12-04', weekday: 6, logged: false, isToday: false, future: true },
      { date: '2026-12-05', weekday: 7, logged: false, isToday: false, future: true },
      { date: '2026-12-06', weekday: 1, logged: false, isToday: false, future: true },
    ]);
  });
});
