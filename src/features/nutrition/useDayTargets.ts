import { useLiveQuery } from '@/db/useLiveQuery';
import { activeGoalQuery } from '@/features/body/body-goals.repo';

import type { Targets } from './reports';

/**
 * The running phase's daily calories and macros, live; null while no phase runs. What a day
 * plan is fitted to (`fitPlan`), read where the Nutrition tab's own `useBodyLog` is not.
 */
export const useDayTargets = (userId: string): Targets | null => {
  const { data } = useLiveQuery(activeGoalQuery(userId), [userId]);
  const goal = data[0];
  return goal
    ? { kcal: goal.targetKcal, proteinG: goal.proteinG, carbsG: goal.carbsG, fatG: goal.fatG }
    : null;
};
