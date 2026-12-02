import { and, asc, desc, eq, inArray } from 'drizzle-orm';

import { db } from '@/db/client';
import { customFoods, foodBarcodes } from '@/db/schema';
import { randomId } from '@/lib/crypto';

import { createCustomFood, type CustomFoodInput } from './food-log.repo';

/**
 * The lifter's own foods by the codes printed on their packages (`food_barcodes`, LOCAL ONLY —
 * `custom_foods` syncs, and a code on it waits for the web while sync is paused). Codes are
 * canonical (`barcode.ts`). A food's codes go with it (`deleteCustomFood`); nothing here syncs,
 * so no delete records a tombstone.
 */

/** Live query: the lifter's own food that carries one of `codes`, the newest link first, as at
 * most one row. No codes, no row. */
export const ownFoodByCodesQuery = (userId: string, codes: readonly string[]) =>
  db
    .select({ food: customFoods })
    .from(foodBarcodes)
    .innerJoin(customFoods, eq(customFoods.id, foodBarcodes.customFoodId))
    .where(
      and(
        eq(foodBarcodes.userId, userId),
        eq(customFoods.userId, userId),
        // An empty IN is no valid SQL: a code no package carries stands in.
        inArray(foodBarcodes.code, codes.length ? [...codes] : ['']),
      ),
    )
    .orderBy(desc(foodBarcodes.updatedAt))
    .limit(1);

/** Live query: the codes one of the lifter's own foods carries, as its form lists them. */
export const foodCodesQuery = (userId: string, customFoodId: string) =>
  db
    .select({ code: foodBarcodes.code })
    .from(foodBarcodes)
    .where(and(eq(foodBarcodes.userId, userId), eq(foodBarcodes.customFoodId, customFoodId)))
    .orderBy(asc(foodBarcodes.code));

/** `code` now finds `customFoodId`: one food per (user, code), the newest link winning. */
export const linkBarcode = (userId: string, code: string, customFoodId: string): void => {
  const now = new Date();
  db.insert(foodBarcodes)
    .values({ id: randomId(), userId, code, customFoodId, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({
      target: [foodBarcodes.userId, foodBarcodes.code],
      set: { customFoodId, updatedAt: now },
    })
    .run();
};

/** A food made from a package: the food and its code in one write, so a scan finds it next. */
export const createFoodWithCode = (userId: string, input: CustomFoodInput, code: string) =>
  db.transaction(() => {
    const food = createCustomFood(userId, input);
    linkBarcode(userId, code, food.id);
    return food;
  });
