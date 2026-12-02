import { useMemo } from 'react';

import { useLiveQuery } from '@/db/useLiveQuery';
import { activeGoalQuery } from '@/features/body/body-goals.repo';
import { addDays } from '@/features/body/weekly';

import { byMeal, sumTotals } from './diary';
import { dayEntriesQuery, entriesBetweenQuery } from './food-log.repo';
import { weekReport, type Targets } from './reports';
import { dayWaterQuery } from './water.repo';

/** One day of the diary: its entries, by meal, and their totals. */
export const useDiary = (userId: string, date: string) => {
  const { data: entries } = useLiveQuery(dayEntriesQuery(userId, date), [userId, date]);
  return useMemo(
    () => ({ entries, meals: byMeal(entries), totals: sumTotals(entries) }),
    [entries],
  );
};

/**
 * The running phase's daily targets — calories and macros — live, or null while no phase runs:
 * what a food's share is measured against, the day's totals are read against and a day plan is
 * fitted to (`fitPlan`). The same object while the goal row is. Deps: the user resolves after
 * mount (`useLiveQuery`'s rule).
 */
export const usePhaseTargets = (userId: string): Targets | null => {
  const { data } = useLiveQuery(activeGoalQuery(userId), [userId]);
  const goal = data[0];
  return useMemo(
    () =>
      goal
        ? { kcal: goal.targetKcal, proteinG: goal.proteinG, carbsG: goal.carbsG, fatG: goal.fatG }
        : null,
    [goal],
  );
};

/** The report of the week starting `start` (a Monday, `weekStartOf`), its days after `today`
 * left out: planned, not eaten. */
export const useWeekReport = (userId: string, start: string, today: string) => {
  const end = addDays(start, 6);
  const { data } = useLiveQuery(entriesBetweenQuery(userId, start, end), [userId, start, end]);
  return useMemo(() => weekReport(data, start, today), [data, start, today]);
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
