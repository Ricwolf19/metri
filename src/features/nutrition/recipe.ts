import { sumTotals, type Totals } from './diary';
import type { Per100 } from './foods';

/**
 * A recipe's numbers, pure: what its ingredients add up to, one serving of it, and the label of
 * the own food it is logged through (`recipes.foodId`). The dish's weight is what it weighs
 * cooked when the lifter weighed it (water boils off, rice drinks it), else the raw ingredients'
 * sum; it sets the per 100 g and the grams of a serving, never the calories, which are the
 * ingredients' whatever the pot did.
 */

/** An ingredient as a recipe holds it: its weight and the totals of that weight. */
export type RecipeLine = Totals & { grams: number };

/** Past these, a recipe is a typo: a pot no kitchen cooks. */
export const RECIPE_LIMIT = { servings: 100, items: 60, cookedG: 50_000 } as const;

const tenth = (n: number): number => Math.round(n * 10) / 10;
const hundredth = (n: number): number => Math.round(n * 100) / 100;

/** What the ingredients weigh together, raw. */
export const rawWeight = (items: readonly Pick<RecipeLine, 'grams'>[]): number =>
  tenth(items.reduce((sum, i) => sum + Math.max(0, i.grams), 0));

/** The dish's weight: cooked when weighed, else the raw sum. */
export const dishWeight = (
  items: readonly Pick<RecipeLine, 'grams'>[],
  cookedG: number | null,
): number => (cookedG != null && cookedG > 0 ? tenth(cookedG) : rawWeight(items));

/** The whole pot: every ingredient's totals added up. */
export const recipeTotals = (items: readonly Totals[]): Totals => sumTotals(items);

/** One serving of `servings`: the pot's totals shared out, calories whole, the rest to 0.1 g. */
export const perServing = (items: readonly Totals[], servings: number): Totals => {
  const total = recipeTotals(items);
  const n = Math.max(1, servings);
  return {
    kcal: Math.round(total.kcal / n),
    proteinG: tenth(total.proteinG / n),
    carbsG: tenth(total.carbsG / n),
    fatG: tenth(total.fatG / n),
    fiberG: tenth(total.fiberG / n),
  };
};

/** The grams of one serving of the dish; null while it weighs nothing. */
export const servingGrams = (
  items: readonly Pick<RecipeLine, 'grams'>[],
  servings: number,
  cookedG: number | null,
): number | null => {
  const weight = dishWeight(items, cookedG);
  return weight > 0 ? tenth(weight / Math.max(1, servings)) : null;
};

/** 100 g of the dish, kept to 0.01 so a serving logged from it matches `perServing`. */
export const recipePer100 = (
  items: readonly RecipeLine[],
  cookedG: number | null,
): Per100 | null => {
  const weight = dishWeight(items, cookedG);
  if (!(weight > 0)) return null;
  const total = recipeTotals(items);
  const k = 100 / weight;
  return {
    kcal: hundredth(total.kcal * k),
    proteinG: hundredth(total.proteinG * k),
    carbsG: hundredth(total.carbsG * k),
    fatG: hundredth(total.fatG * k),
    fiberG: hundredth(total.fiberG * k),
  };
};

/** The own food a recipe is logged through, as `custom_foods` stores one (per 100 g, a serving
 * in grams); null for a recipe that weighs nothing yet. */
export const recipeFood = (
  recipe: { name: string; servings: number; cookedG: number | null },
  items: readonly RecipeLine[],
): (Per100 & { name: string; servingG: number }) | null => {
  const per100 = recipePer100(items, recipe.cookedG);
  const servingG = servingGrams(items, recipe.servings, recipe.cookedG);
  if (!per100 || servingG == null) return null;
  return { name: recipe.name, ...per100, servingG };
};
