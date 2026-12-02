import { addDays } from '@/features/body/weekly';
import { dateFromKey } from '@/features/training/dates';

import { weekDays, weekStartOf } from './reports';

/**
 * The diary's habit line, pure: how many days in a row food was logged, and this week's seven
 * days with the ones that were. Said positively — a day not logged yet is a day to log, never a
 * failure — and a streak counts on through today until the day is over.
 */

/** How far back the streak is read: a year of days, more than any streak needs to be told. */
export const STREAK_WINDOW_DAYS = 366;

/**
 * Days in a row with food logged, ending today — or ending yesterday while today has nothing yet
 * (the day is not over). 0 when neither was logged. A day after today (copied ahead) never
 * counts: it has not been eaten.
 */
export const foodStreak = (logged: ReadonlySet<string>, today: string): number => {
  let day = logged.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (logged.has(day) && n < STREAK_WINDOW_DAYS) {
    n += 1;
    day = addDays(day, -1);
  }
  return n;
};

export type StreakDay = {
  date: string;
  /** Expo-numbered weekday (1 = Sunday … 7 = Saturday), for its letter. */
  weekday: number;
  logged: boolean;
  isToday: boolean;
  /** After today: not a day yet, whatever it holds. */
  future: boolean;
};

/** This week, Monday first, each day with whether food was logged on it. */
export const weekStrip = (logged: ReadonlySet<string>, today: string): StreakDay[] =>
  weekDays(weekStartOf(today)).map((date) => ({
    date,
    weekday: dateFromKey(date).getDay() + 1,
    logged: date <= today && logged.has(date),
    isToday: date === today,
    future: date > today,
  }));
