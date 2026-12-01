import { useMemo } from 'react';

import { useLiveQuery } from '@/db/useLiveQuery';
import { addDays } from '@/features/body/weekly';

import { byMeal, sumTotals } from './diary';
import { dayEntriesQuery, entriesBetweenQuery } from './food-log.repo';
import { weekReport } from './reports';
import { dayWaterQuery } from './water.repo';

/** One day of the diary: its entries, by meal, and their totals. */
export const useDiary = (userId: string, date: string) => {
  const { data: entries } = useLiveQuery(dayEntriesQuery(userId, date), [userId, date]);
  return useMemo(
    () => ({ entries, meals: byMeal(entries), totals: sumTotals(entries) }),
    [entries],
  );
};

/** The report of the week starting `start` (a Monday, `weekStartOf`). */
export const useWeekReport = (userId: string, start: string) => {
  const end = addDays(start, 6);
  const { data } = useLiveQuery(entriesBetweenQuery(userId, start, end), [userId, start, end]);
  return useMemo(() => weekReport(data, start), [data, start]);
};

/**
 * A day's food and water as read elsewhere (the calendar's day sheet). Deps are load-bearing:
 * a sheet mounts closed and is reopened for many dates.
 */
export const useDayFood = (userId: string, date: string) => {
  const { data: entries } = useLiveQuery(dayEntriesQuery(userId, date), [userId, date]);
  const { data: drinks } = useLiveQuery(dayWaterQuery(userId, date), [userId, date]);
  return { entries, drinks, any: entries.length > 0 || drinks.length > 0 };
};
