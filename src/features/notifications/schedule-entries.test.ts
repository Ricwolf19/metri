import { describe, expect, it } from 'vitest';

import { isDailyAtOneTime, scheduleEntries, toggleWeekday } from './schedule-entries';

describe('scheduleEntries', () => {
  it('fans a single time out over the weekdays', () => {
    expect(scheduleEntries({ enabled: true, hour: 7, minute: 30, weekdays: [2, 5] })).toEqual([
      { weekday: 2, hour: 7, minute: 30 },
      { weekday: 5, hour: 7, minute: 30 },
    ]);
  });

  // Stored JSON outlives builds: a repeated or impossible day is never scheduled.
  it('drops repeated and impossible weekdays, in weekday order', () => {
    expect(
      scheduleEntries({ enabled: true, hour: 9, minute: 0, weekdays: [5, 2, 5, 0, 8, 2.5] }),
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
