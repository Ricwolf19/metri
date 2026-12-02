import { db } from '@/db/client';
import { foodLogs, type FoodLog } from '@/db/schema';
import { randomId } from '@/lib/crypto';

/** What a copy reads of an entry: what was eaten, and the meal it was eaten at. */
export type CopySource = Pick<
  FoodLog,
  'meal' | 'foodId' | 'name' | 'grams' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG'
>;

/**
 * Copy diary entries to other days, each into its own meal (an entry, a meal or a whole day,
 * free — FatSecret charges for it). Every copy is a NEW entry: a fresh id, the lifter as owner,
 * stamped now, its snapshot as it was (a catalogue food still re-resolves its name). Within a
 * day the copies keep the source's order (`createdAt` a millisecond apart). One transaction:
 * all of it lands, or none. Returns the rows written.
 */
export const copyEntries = (
  userId: string,
  entries: readonly CopySource[],
  days: readonly string[],
): number => {
  const targets = [...new Set(days)].sort();
  if (!entries.length || !targets.length) return 0;
  const now = Date.now();
  let written = 0;
  db.transaction((tx) => {
    for (const date of targets) {
      entries.forEach((e, i) => {
        const at = new Date(now + i);
        tx.insert(foodLogs)
          .values({
            id: randomId(),
            userId,
            date,
            meal: e.meal,
            foodId: e.foodId,
            name: e.name,
            grams: e.grams,
            kcal: e.kcal,
            proteinG: e.proteinG,
            carbsG: e.carbsG,
            fatG: e.fatG,
            fiberG: e.fiberG,
            createdAt: at,
            updatedAt: at,
          })
          .run();
        written += 1;
      });
    }
  });
  return written;
};
