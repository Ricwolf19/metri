import { and, asc, desc, eq, gte, isNotNull, lte } from 'drizzle-orm';

import { db } from '@/db/client';
import {
  customFoods,
  foodBarcodes,
  foodFavorites,
  foodLogs,
  type FoodLog,
  type Meal,
} from '@/db/schema';
import { recordDeletion } from '@/features/sync/tombstones';
import { randomId } from '@/lib/crypto';

import type { Totals } from './diary';

export type NewEntry = Totals & {
  date: string;
  meal: Meal;
  /** Catalogue slug or custom-food id; null for a quick-add. */
  foodId: string | null;
  name: string;
  grams: number | null;
};

export const addEntry = (userId: string, entry: NewEntry): FoodLog => {
  const [row] = db
    .insert(foodLogs)
    .values({ id: randomId(), userId, ...entry })
    .returning()
    .all();
  return row;
};

/**
 * Change a logged entry in place (the food detail's entry mode): its meal, or its amount with the
 * totals that amount holds — a new snapshot the caller computes. `updatedAt` moves so sync carries
 * the change.
 */
export const updateEntry = (
  id: string,
  patch: Partial<Pick<NewEntry, 'meal' | 'name' | 'grams' | keyof Totals>>,
): void => {
  db.update(foodLogs)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(foodLogs.id, id))
    .run();
};

export const deleteEntry = (id: string): void => {
  db.delete(foodLogs).where(eq(foodLogs.id, id)).run();
  recordDeletion('food_logs', id);
};

/** Live query: one day's entries in the order they were logged. */
export const dayEntriesQuery = (userId: string, date: string) =>
  db
    .select()
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), eq(foodLogs.date, date)))
    .orderBy(asc(foodLogs.createdAt));

/**
 * Live query: the day of the lifter's newest diary entry, as at most one row —
 * enough to tell whether they keep the diary (`usesDiary`).
 */
export const lastEntryDateQuery = (userId: string) =>
  db
    .select({ date: foodLogs.date })
    .from(foodLogs)
    .where(eq(foodLogs.userId, userId))
    .orderBy(desc(foodLogs.date))
    .limit(1);

/** Live query: the entries of a span of days ('YYYY-MM-DD', both ends in), for the reports. */
export const entriesBetweenQuery = (userId: string, from: string, to: string) =>
  db
    .select({
      date: foodLogs.date,
      meal: foodLogs.meal,
      kcal: foodLogs.kcal,
      proteinG: foodLogs.proteinG,
      carbsG: foodLogs.carbsG,
      fatG: foodLogs.fatG,
      fiberG: foodLogs.fiberG,
    })
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), gte(foodLogs.date, from), lte(foodLogs.date, to)));

/**
 * Live query: the newest entries that link a food, enough of them for `limit` foods once each
 * (`recentFoods` reduces them) — so History shows what a row's + logged a moment ago.
 */
export const recentEntriesQuery = (userId: string, limit: number) =>
  db
    .select({ foodId: foodLogs.foodId, grams: foodLogs.grams })
    .from(foodLogs)
    .where(and(eq(foodLogs.userId, userId), isNotNull(foodLogs.foodId)))
    .orderBy(desc(foodLogs.createdAt))
    .limit(limit * 6);

export type CustomFoodInput = {
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  servingG: number;
};

export const customFoodsQuery = (userId: string) =>
  db
    .select()
    .from(customFoods)
    .where(eq(customFoods.userId, userId))
    .orderBy(asc(customFoods.name));

/** Live query: one of the lifter's own foods, as at most one row (the edit form's load). */
export const customFoodQuery = (userId: string, id: string) =>
  db
    .select()
    .from(customFoods)
    .where(and(eq(customFoods.userId, userId), eq(customFoods.id, id)))
    .limit(1);

export const createCustomFood = (userId: string, input: CustomFoodInput) => {
  const [row] = db
    .insert(customFoods)
    .values({ id: randomId(), userId, ...input })
    .returning()
    .all();
  return row;
};

/** A corrected label. Entries already logged keep their snapshot: what was eaten stays eaten. */
export const updateCustomFood = (id: string, input: CustomFoodInput): void => {
  db.update(customFoods)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(customFoods.id, id))
    .run();
};

/** Logged entries keep their own snapshot, so deleting a food never touches history. Its
 * barcodes and its star go with it (both local only: no tombstone). */
export const deleteCustomFood = (id: string): void => {
  db.transaction((tx) => {
    tx.delete(customFoods).where(eq(customFoods.id, id)).run();
    tx.delete(foodBarcodes).where(eq(foodBarcodes.customFoodId, id)).run();
    tx.delete(foodFavorites).where(eq(foodFavorites.foodId, id)).run();
  });
  recordDeletion('custom_foods', id);
};

type MealEntries = { date: string; meal: Meal; items: Omit<NewEntry, 'date' | 'meal'>[] };

/**
 * Log a meal idea as its INGREDIENT rows, not as one lump: the lifter can then
 * drop the avocado they skipped or change the rice without losing the rest.
 * `scaled` lets a plan or a portion tweak scale every ingredient at once.
 */
export const addMealEntries = (userId: string, meal: MealEntries): void =>
  addMealsEntries(userId, [meal]);

/** Several meals' ingredient rows (a day plan's) in ONE transaction: all of them land, or none. */
export const addMealsEntries = (userId: string, meals: readonly MealEntries[]): void => {
  db.transaction((tx) => {
    for (const { date, meal, items } of meals) {
      for (const item of items) {
        tx.insert(foodLogs)
          .values({ id: randomId(), userId, ...item, date, meal })
          .run();
      }
    }
  });
};
