import type { Meal } from '@/db/schema';
import { addDays } from '@/features/body/weekly';
import { dateFromKey } from '@/features/training/dates';

import { mealOf, MEALS, sumTotals, type Totals } from './diary';

/**
 * The Nutrition tab's reports, a calendar week at a time (Monday first, the app's week): the
 * calories of each day against the goal and the week's average, the split by meal, the macros
 * of each day, and the nutrients against their goals. Pure, so the numbers are tested without
 * a chart. An unlogged day is unknown, not zero: it draws no bar and joins no average or goal.
 */

/** The Monday of the week holding `date` ('YYYY-MM-DD'). */
export const weekStartOf = (date: string): string => {
  const weekday = dateFromKey(date).getDay(); // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7));
};

/** The seven days of the week starting `start`, Monday to Sunday. */
export const weekDays = (start: string): string[] =>
  Array.from({ length: 7 }, (_, i) => addDays(start, i));

export type DayReport = {
  date: string;
  /** Anything eaten that day; water alone does not log a day of food. */
  logged: boolean;
  totals: Totals;
  /** Calories per meal. */
  meals: Record<Meal, number>;
};

type MealShare = {
  meal: Meal;
  /** Calories a logged day, on average. */
  avgKcal: number;
  /** Share of the week's calories, in whole percent; the meals add up to 100. */
  percent: number;
};

export type WeekReport = {
  days: DayReport[];
  daysLogged: number;
  /** The logged days' sum. */
  total: Totals;
  /** Per logged day; null with none. */
  average: Totals | null;
  meals: MealShare[];
};

type Eaten = Totals & { date: string; meal: Meal };

const noMeals = (): Record<Meal, number> =>
  Object.fromEntries(MEALS.map((m) => [m, 0])) as Record<Meal, number>;

/**
 * Whole percents of `values` that add up to exactly 100 (largest remainder): rounding each
 * on its own showed 33 + 33 + 33. All zeros stay zeros.
 */
export const percentages = (values: readonly number[]): number[] => {
  const total = values.reduce((s, v) => s + Math.max(0, v), 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / total) * 100);
  const floors = exact.map(Math.floor);
  let left = 100 - floors.reduce((s, v) => s + v, 0);
  // Remainders compared to the billionth: 500 and 1,600 of 4,400 leave the same .3636…, and
  // float noise must not pick between them — the earlier meal does.
  const order = exact
    .map((v, i) => ({ i, rest: Math.round((v - Math.floor(v)) * 1e9) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
};

const divide = (t: Totals, n: number): Totals => ({
  kcal: Math.round(t.kcal / n),
  proteinG: Math.round((t.proteinG / n) * 10) / 10,
  carbsG: Math.round((t.carbsG / n) * 10) / 10,
  fatG: Math.round((t.fatG / n) * 10) / 10,
  fiberG: Math.round((t.fiberG / n) * 10) / 10,
});

/**
 * The week starting `start`, from the entries that fall in it (others are ignored). A day after
 * `today` is PLANNED, not eaten (a copy may land up to a month ahead, `copy-days.ts`): it reads
 * as unlogged, as the streak reads it, so a week planned ahead never moves an average.
 */
export const weekReport = (
  entries: readonly Eaten[],
  start: string,
  today?: string,
): WeekReport => {
  const days = weekDays(start).map((date): DayReport => {
    const ahead = today !== undefined && date > today;
    const eaten = ahead ? [] : entries.filter((e) => e.date === date);
    const meals = noMeals();
    // A meal this build does not know was still eaten: Other, as the diary files it.
    for (const e of eaten) meals[mealOf(e.meal)] += e.kcal;
    return { date, logged: eaten.length > 0, totals: sumTotals(eaten), meals };
  });
  const logged = days.filter((d) => d.logged);
  const total = sumTotals(logged.map((d) => d.totals));
  const mealKcal = MEALS.map((m) => logged.reduce((s, d) => s + d.meals[m], 0));
  const percent = percentages(mealKcal);
  return {
    days,
    daysLogged: logged.length,
    total,
    average: logged.length ? divide(total, logged.length) : null,
    meals: MEALS.map((meal, i) => ({
      meal,
      avgKcal: logged.length ? Math.round(mealKcal[i] / logged.length) : 0,
      percent: percent[i],
    })),
  };
};

/** Energy per gram (Atwater): what each macro's share of a day is weighed by. */
const KCAL_PER_G = { proteinG: 4, carbsG: 4, fatG: 9 } as const;

/** Protein, carbs and fat as whole percents of the energy they bring (adding up to 100);
 * zeros for a day without them. */
export const macroSplit = (t: Pick<Totals, 'proteinG' | 'carbsG' | 'fatG'>): number[] =>
  percentages([
    t.proteinG * KCAL_PER_G.proteinG,
    t.carbsG * KCAL_PER_G.carbsG,
    t.fatG * KCAL_PER_G.fatG,
  ]);

/**
 * Fiber's goal, from the calories: 14 g per 1,000 kcal, the adequate intake the US and Canadian
 * dietary reference intakes set (and the Dietary Guidelines repeat). The phase sets no fiber
 * target of its own, so this one follows its calories.
 */
export const FIBER_G_PER_1000_KCAL = 14;

export type Targets = { kcal: number; proteinG: number; carbsG: number; fatG: number };

export type NutrientKey = keyof Totals;

export type NutrientRow = {
  key: NutrientKey;
  total: number;
  /** The daily target times the days logged; null without a phase. */
  goal: number | null;
  /** Total minus goal; null without a goal. */
  diff: number | null;
};

const NUTRIENTS: readonly NutrientKey[] = ['kcal', 'proteinG', 'carbsG', 'fatG', 'fiberG'];

/** The nutrients table: the logged days' total against the goal for those same days — an
 * unlogged day adds to neither. */
export const nutrientRows = (report: WeekReport, targets: Targets | null): NutrientRow[] => {
  const daily: Record<NutrientKey, number> | null = targets
    ? { ...targets, fiberG: (targets.kcal / 1000) * FIBER_G_PER_1000_KCAL }
    : null;
  return NUTRIENTS.map((key) => {
    const total = report.total[key];
    const goal = daily ? Math.round(daily[key] * report.daysLogged) : null;
    return { key, total, goal, diff: goal != null ? Math.round(total) - goal : null };
  });
};
