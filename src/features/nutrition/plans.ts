import type { LocaleCode } from '@/lib/storage';

import { scale, sumTotals, type Totals } from './diary';
import type { CatalogFood } from './foods';
import { mealById, mealIngredients, mealTotals, type MealSeed } from './meals';
import type { Targets } from './reports';

import type { Meal } from '@/db/schema';

/**
 * Day plans — worked EXAMPLES, not prescriptions: the amounts come from the meal
 * ideas, so as written a plan is logged and then adjusted. With a running phase a
 * plan is FITTED to it (owner's call, 2026-12-02: calories differ from one lifter
 * to the next): every amount times the one factor that takes the day to the
 * phase's calories, in kitchen steps (`fitPlan`) — the plan's proportions kept,
 * the day's macros read against the phase's. They reference meals by id and live
 * in code (no table, no seeding): nothing here is user data. Ids are a contract —
 * never rename or reuse one.
 */
export type PlanSeed = {
  id: string;
  en: string;
  es: string;
  descriptionEn: string;
  descriptionEs: string;
  vegan: boolean;
  meals: { slot: Meal; mealId: string }[];
};

export const PLAN_SEEDS: PlanSeed[] = [
  {
    id: 'metri-plate',
    en: 'Metri Plate',
    es: 'Plato Metri',
    descriptionEn:
      'The default day: protein at every meal, carbs around training, vegetables at lunch and dinner.',
    descriptionEs:
      'El día base: proteína en cada comida, carbohidratos alrededor del entrenamiento y verduras en comida y cena.',
    vegan: false,
    meals: [
      { slot: 'breakfast', mealId: 'avocado-egg-toast' },
      { slot: 'lunch', mealId: 'chicken-quinoa-salad' },
      { slot: 'dinner', mealId: 'salmon-quinoa-asparagus' },
      { slot: 'snack', mealId: 'yogurt-fruit-granola' },
    ],
  },
  {
    id: 'metri-lean',
    en: 'Metri Lean',
    es: 'Metri Definición',
    descriptionEn:
      'Leaner sources and lighter fats, for a day in a deficit: high protein, high volume, enough carbs to still train hard.',
    descriptionEs:
      'Fuentes más magras y menos grasa, para un día en déficit: mucha proteína, mucho volumen y los carbohidratos suficientes para seguir entrenando fuerte.',
    vegan: false,
    meals: [
      { slot: 'breakfast', mealId: 'sweet-potato-cottage' },
      { slot: 'lunch', mealId: 'tuna-chickpea-salad' },
      { slot: 'dinner', mealId: 'cod-broccoli-quinoa' },
      { slot: 'snack', mealId: 'protein-fruit-shake' },
    ],
  },
  {
    id: 'metri-plant',
    en: 'Metri Plant-based',
    es: 'Metri Vegano',
    descriptionEn:
      'A fully plant-based day. Protein is the part to watch: every meal carries a real source, not just the grain.',
    descriptionEs:
      'Un día 100% vegetal. La proteína es lo que hay que cuidar: cada comida trae una fuente real, no solo el cereal.',
    vegan: true,
    meals: [
      { slot: 'breakfast', mealId: 'tofu-scramble-toast' },
      { slot: 'lunch', mealId: 'quinoa-edamame-salad' },
      { slot: 'dinner', mealId: 'tempeh-rice-bowl' },
      { slot: 'snack', mealId: 'green-protein-shake' },
    ],
  },
];

export const planName = (plan: PlanSeed, locale: LocaleCode): string =>
  locale === 'es' ? plan.es : plan.en;

export const planDescription = (plan: PlanSeed, locale: LocaleCode): string =>
  locale === 'es' ? plan.descriptionEs : plan.descriptionEn;

const BY_ID = new Map(PLAN_SEEDS.map((p) => [p.id, p]));
export const planById = (id: string): PlanSeed | undefined => BY_ID.get(id);

/** The plan's meals, resolved; an entry pointing at an unknown meal is dropped. */
export const planMeals = (plan: PlanSeed): { slot: Meal; meal: MealSeed }[] =>
  plan.meals.flatMap((m) => {
    const meal = mealById(m.mealId);
    return meal ? [{ slot: m.slot, meal }] : [];
  });

export const planTotals = (plan: PlanSeed): Totals =>
  sumTotals(planMeals(plan).map(({ meal }) => mealTotals(meal)));

/**
 * An amount as a kitchen measures it: to the gram under 10 g (a spoon of honey, of oil), to
 * 5 g under 50 g (a slice, a handful), to 10 g from there (a fillet, a bowl). Never rounded
 * away to nothing: a part of the recipe stays a part of it.
 */
export const kitchenGrams = (grams: number): number => {
  if (!(grams > 0)) return 0;
  const step = grams < 10 ? 1 : grams < 50 ? 5 : 10;
  return Math.max(step, Math.round(grams / step) * step);
};

/**
 * What a plan's amounts are multiplied by to reach `targetKcal`: the plan's own day as
 * written is 1. A target that is not a positive number fits nothing (1).
 */
const isTarget = (kcal: number | null | undefined): kcal is number =>
  kcal != null && Number.isFinite(kcal) && kcal > 0;

export const planFactor = (plan: PlanSeed, targetKcal: number | null | undefined): number => {
  const kcal = planTotals(plan).kcal;
  return isTarget(targetKcal) && kcal > 0 ? targetKcal / kcal : 1;
};

type FittedItem = { food: CatalogFood; grams: number; totals: Totals };

/**
 * A meal's ingredients times `factor`, each in kitchen steps and its totals counted again
 * from the amount it ends at (what gets logged). A factor of 1 keeps the recipe's amounts.
 */
export const fitIngredients = (meal: MealSeed, factor: number): FittedItem[] =>
  mealIngredients(meal).map((i) => {
    const grams = factor === 1 ? i.grams : kitchenGrams(i.grams * factor);
    return { food: i.food, grams, totals: grams === i.grams ? i.totals : scale(i.food, grams) };
  });

export type FittedPlan = {
  /** The one multiplier every amount took: 1 as written. */
  factor: number;
  /** The calories it was fitted to; null when it is the plan as written. */
  targetKcal: number | null;
  meals: { slot: Meal; meal: MealSeed; items: FittedItem[]; totals: Totals }[];
  /** The day as it adds up after the rounding: near the target, never claimed to be it. */
  totals: Totals;
};

/**
 * The plan fitted to a day's calories — or as written with no target. One factor for the
 * whole day keeps the plan's proportions (its split between meals, between protein, carbs
 * and fat); the kitchen rounding moves the total a little, which is why the day's own total
 * is what gets shown beside the target.
 */
export const fitPlan = (plan: PlanSeed, targetKcal: number | null): FittedPlan => {
  const factor = planFactor(plan, targetKcal);
  const meals = planMeals(plan).map(({ slot, meal }) => {
    const items = fitIngredients(meal, factor);
    return { slot, meal, items, totals: sumTotals(items.map((i) => i.totals)) };
  });
  return {
    factor,
    targetKcal: isTarget(targetKcal) ? targetKcal : null,
    meals,
    totals: sumTotals(meals.map((m) => m.totals)),
  };
};

type TargetGap = {
  key: 'kcal' | 'proteinG' | 'carbsG' | 'fatG';
  /** The day's amount, whole. */
  value: number;
  target: number;
  /** `value − target`, whole: over or under is said by its sign, never by a colour. */
  diff: number;
};

/** A day's calories and macros against the phase's, row by row. */
export const targetGaps = (totals: Totals, targets: Targets): TargetGap[] =>
  (['kcal', 'proteinG', 'carbsG', 'fatG'] as const).map((key) => {
    const value = Math.round(totals[key]);
    const target = Math.round(targets[key]);
    return { key, value, target, diff: value - target };
  });
