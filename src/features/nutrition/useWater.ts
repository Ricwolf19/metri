import { useMemo } from 'react';

import type { ActivityLevel } from '@/db/schema';
import { useLiveQuery } from '@/db/useLiveQuery';
import { calculationHistoryQuery } from '@/features/calculators/history.repo';

import { totalMl, waterTarget } from './water';
import { dayWaterQuery } from './water.repo';

/** One day's water (newest drink first), its total, and the day's target. */
export const useWater = (
  userId: string,
  date: string,
  weightKg: number | null,
  activity: ActivityLevel | null,
) => {
  const { data: drinks } = useLiveQuery(dayWaterQuery(userId, date), [userId, date]);
  const { data: kept } = useLiveQuery(calculationHistoryQuery(userId, 'water', 1), [userId]);
  const keptInputs = kept[0]?.inputs ?? null;

  return useMemo(
    () => ({
      drinks,
      totalMl: totalMl(drinks),
      target: waterTarget({ kept: keptInputs, weightKg, activity }),
    }),
    [drinks, keptInputs, weightKg, activity],
  );
};
