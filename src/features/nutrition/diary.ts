import type { Meal } from '@/db/schema';

import type { Per100 } from './foods';

/**
 * The number that matters here is the WEEKLY AVERAGE of calories over the days logged, not
 * any one day: a single day over or under means nothing, and it is the average that is
 * compared with the weight trend when deciding whether to adjust a phase (`reports.ts`).
 */

/** Every meal in the day's order; `other` last, the catch-all (owner's call, 2026-12-01). */
export const MEALS: readonly Meal[] = ['breakfast', 'lunch', 'dinner', 'snack', 'other'];

export type Totals = Per100;

const ZERO: Totals = { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 };
const round1 = (n: number): number => Math.round(n * 10) / 10;

export const scale = (per100: Per100, grams: number): Totals => {
  const k = Math.max(0, grams) / 100;
  return {
    kcal: Math.round(per100.kcal * k),
    proteinG: round1(per100.proteinG * k),
    carbsG: round1(per100.carbsG * k),
    fatG: round1(per100.fatG * k),
    fiberG: round1(per100.fiberG * k),
  };
};

export const sumTotals = (entries: readonly Totals[]): Totals =>
  entries.reduce<Totals>(
    (acc, e) => ({
      kcal: acc.kcal + e.kcal,
      proteinG: round1(acc.proteinG + e.proteinG),
      carbsG: round1(acc.carbsG + e.carbsG),
      fatG: round1(acc.fatG + e.fatG),
      fiberG: round1(acc.fiberG + e.fiberG),
    }),
    ZERO,
  );

/**
 * The meal a stored row is filed under. `meal` is stored text: one this build does not know (a
 * newer device's, through sync) was still eaten, so it reads as Other. Checked against `MEALS`,
 * never by indexing an object — a row naming `constructor` found Object's own and broke the day.
 */
export const mealOf = (meal: string): Meal =>
  (MEALS as readonly string[]).includes(meal) ? (meal as Meal) : 'other';

/** Entries grouped per meal, every meal present so the screen never reflows. */
export const byMeal = <T extends { meal: Meal }>(entries: readonly T[]): Record<Meal, T[]> => {
  const out = Object.fromEntries(MEALS.map((m) => [m, [] as T[]])) as Record<Meal, T[]>;
  for (const e of entries) out[mealOf(e.meal)].push(e);
  return out;
};

/** Share of a target reached, clamped for a progress bar; 0 with no target. */
export const progress = (value: number, target: number | null | undefined): number =>
  target && target > 0 ? Math.max(0, Math.min(1, value / target)) : 0;
