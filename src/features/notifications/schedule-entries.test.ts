import { describe, expect, it } from 'vitest';

import {
  isDailyAtOneTime,
  monthDayOf,
  monthDaysOf,
  scheduleEntries,
  timesPerMonthOf,
  toggleWeekday,
} from './schedule-entries';

describe('scheduleEntries', () => {
  it('fans a single time out over the weekdays', () => {
    expect(
      scheduleEntries({
        enabled: true,
        hour: 7,
        minute: 30,
        weekdays: [2, 5],
        monthDay: 1,
        timesPerMonth: 1,
      }),
    ).toEqual([
      { weekday: 2, hour: 7, minute: 30 },
      { weekday: 5, hour: 7, minute: 30 },
    ]);
  });

  // Stored JSON outlives builds: a repeated or impossible day is never scheduled.
  it('drops repeated and impossible weekdays, in weekday order', () => {
    expect(
      scheduleEntries({
        enabled: true,
        hour: 9,
        minute: 0,
        weekdays: [5, 2, 5, 0, 8, 2.5],
        monthDay: 1,
        timesPerMonth: 1,
      }),
    ).toEqual([
      { weekday: 2, hour: 9, minute: 0 },
      { weekday: 5, hour: 9, minute: 0 },
    ]);
  });
});

describe('isDailyAtOneTime', () => {
  const at = (weekday: number, hour = 9) => ({ weekday, hour, minute: 0 });

  it('is true only for all seven weekdays at one time', () => {
    expect(isDailyAtOneTime([1, 2, 3, 4, 5, 6, 7].map((w) => at(w)))).toBe(true);
    expect(isDailyAtOneTime([1, 2, 3, 4, 5, 6].map((w) => at(w)))).toBe(false);
    expect(isDailyAtOneTime([...[1, 2, 3, 4, 5, 6].map((w) => at(w)), at(7, 10)])).toBe(false);
  });
});

describe('toggleWeekday', () => {
  it('adds a day in weekday order and takes one away', () => {
    expect(toggleWeekday([2, 5], 4)).toEqual([2, 4, 5]);
    expect(toggleWeekday([2, 4, 5], 4)).toEqual([2, 5]);
  });

  it('keeps the last day: no days is what the switch is for', () => {
    expect(toggleWeekday([5], 5)).toEqual([5]);
  });
});

describe('monthDayOf', () => {
  it('keeps a day every month has', () => {
    expect(monthDayOf({ monthDay: 1 })).toBe(1);
    expect(monthDayOf({ monthDay: 28 })).toBe(28);
  });

  // A 31st would skip February; stored JSON may hold anything.
  it('clamps to 1–28 and falls back to the 1st on a broken value', () => {
    expect(monthDayOf({ monthDay: 31 })).toBe(28);
    expect(monthDayOf({ monthDay: 0 })).toBe(1);
    expect(monthDayOf({ monthDay: 2.5 })).toBe(1);
    expect(monthDayOf({ monthDay: undefined as unknown as number })).toBe(1);
  });
});

describe('monthDaysOf', () => {
  // Owner's call, 2026-12-01: the tape one to four times a month, evenly spread.
  it('spreads the times evenly from the first day', () => {
    expect(monthDaysOf({ monthDay: 1, timesPerMonth: 1 })).toEqual([1]);
    expect(monthDaysOf({ monthDay: 1, timesPerMonth: 2 })).toEqual([1, 15]);
    expect(monthDaysOf({ monthDay: 1, timesPerMonth: 3 })).toEqual([1, 10, 20]);
    expect(monthDaysOf({ monthDay: 1, timesPerMonth: 4 })).toEqual([1, 8, 15, 22]);
  });

  it('wraps past the 28th, in calendar order', () => {
    expect(monthDaysOf({ monthDay: 20, timesPerMonth: 2 })).toEqual([6, 20]);
    expect(monthDaysOf({ monthDay: 28, timesPerMonth: 4 })).toEqual([7, 14, 21, 28]);
  });

  // Each day is one OS trigger: a repeat would ring twice on the same morning.
  it('names as many distinct days as times, always the first among them', () => {
    for (let monthDay = 1; monthDay <= 28; monthDay++)
      for (let timesPerMonth = 1; timesPerMonth <= 4; timesPerMonth++) {
        const days = monthDaysOf({ monthDay, timesPerMonth });
        expect(new Set(days).size).toBe(timesPerMonth);
        expect(days).toContain(monthDay);
        expect(days.every((d) => d >= 1 && d <= 28)).toBe(true);
        expect([...days].sort((a, b) => a - b)).toEqual(days);
      }
  });

  it('clamps a stored day past the 28th before spreading from it', () => {
    expect(monthDaysOf({ monthDay: 31, timesPerMonth: 2 })).toEqual([14, 28]);
  });

  it('clamps the count to 1–4 and falls back to once on a broken value', () => {
    expect(timesPerMonthOf({ timesPerMonth: 9 })).toBe(4);
    expect(timesPerMonthOf({ timesPerMonth: 0 })).toBe(1);
    expect(timesPerMonthOf({ timesPerMonth: 1.5 })).toBe(1);
    expect(timesPerMonthOf({ timesPerMonth: undefined as unknown as number })).toBe(1);
  });
});
