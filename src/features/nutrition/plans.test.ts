import { describe, expect, it } from 'vitest';

import { mealById, mealIngredients } from './meals';
import {
  fitIngredients,
  fitPlan,
  kitchenGrams,
  PLAN_SEEDS,
  planById,
  planFactor,
  planMeals,
  planTotals,
  targetGaps,
} from './plans';

const plate = planById('metri-plate')!;

describe('kitchenGrams', () => {
  it('rounds to the gram, then to 5 g, then to 10 g as amounts grow', () => {
    expect(kitchenGrams(7.4)).toBe(7);
    expect(kitchenGrams(8.6)).toBe(9);
    expect(kitchenGrams(23)).toBe(25);
    expect(kitchenGrams(47.4)).toBe(45);
    expect(kitchenGrams(117)).toBe(120);
    expect(kitchenGrams(175.5)).toBe(180);
  });

  // A spoon of honey in a small day must not vanish from the recipe.
  it('never rounds a part of the recipe away', () => {
    expect(kitchenGrams(0.3)).toBe(1);
    expect(kitchenGrams(0)).toBe(0);
    expect(kitchenGrams(-5)).toBe(0);
    expect(kitchenGrams(Number.NaN)).toBe(0);
  });
});

describe('planFactor', () => {
  it("is the target over the plan's own day", () => {
    const kcal = planTotals(plate).kcal;
    expect(planFactor(plate, kcal * 1.25)).toBeCloseTo(1.25, 10);
    expect(planFactor(plate, kcal)).toBe(1);
  });

  it('fits nothing without a real target', () => {
    expect(planFactor(plate, null)).toBe(1);
    expect(planFactor(plate, 0)).toBe(1);
    expect(planFactor(plate, -1800)).toBe(1);
    expect(planFactor(plate, Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe('fitIngredients', () => {
  it("keeps the recipe's amounts at a factor of 1", () => {
    const meal = mealById('yogurt-fruit-granola')!;
    expect(fitIngredients(meal, 1).map((i) => i.grams)).toEqual(
      mealIngredients(meal).map((i) => i.grams),
    );
  });

  it('scales every ingredient and counts its totals from the amount it lands on', () => {
    const meal = mealById('yogurt-fruit-granola')!;
    const items = fitIngredients(meal, 1.5);
    // 200 g yogurt, 50 g strawberry, 30 g granola, 7 g honey: 300, 75 → 80, 45, 10.5 → 10.
    expect(items.map((i) => i.grams)).toEqual([300, 80, 45, 10]);
    for (const item of items) {
      expect(item.totals.kcal).toBe(Math.round((item.food.kcal * item.grams) / 100));
    }
  });
});

describe('fitPlan', () => {
  it('is the plan as written with no target', () => {
    const asWritten = fitPlan(plate, null);
    expect(asWritten.factor).toBe(1);
    expect(asWritten.targetKcal).toBeNull();
    expect(asWritten.totals).toEqual(planTotals(plate));
    expect(asWritten.meals.map((m) => m.meal.id)).toEqual(planMeals(plate).map((m) => m.meal.id));
  });

  // The rounding to kitchen steps moves the day a little: it lands near the target,
  // which is why the screen shows the day's own total beside it.
  it.each([1600, 2350, 3200])('lands every plan within 3 %% of %i kcal', (target) => {
    for (const plan of PLAN_SEEDS) {
      const fitted = fitPlan(plan, target);
      expect(fitted.targetKcal).toBe(target);
      expect(Math.abs(fitted.totals.kcal - target) / target).toBeLessThan(0.03);
    }
  });

  it("keeps the plan's proportions: its meals and its macros share the day as before", () => {
    const before = planTotals(plate);
    const after = fitPlan(plate, before.kcal * 1.4).totals;
    const share = (t: typeof before) => (t.proteinG * 4) / t.kcal;
    expect(share(after)).toBeCloseTo(share(before), 1);
    const fitted = fitPlan(plate, before.kcal * 1.4);
    expect(fitted.meals.map((m) => m.slot)).toEqual(planMeals(plate).map((m) => m.slot));
  });

  it('adds the day up from the amounts it would log', () => {
    const fitted = fitPlan(plate, 2600);
    const logged = fitted.meals.flatMap((m) => m.items).reduce((s, i) => s + i.totals.kcal, 0);
    expect(fitted.totals.kcal).toBe(logged);
  });
});

describe('targetGaps', () => {
  it('reads each of calories and the macros against the target, signed', () => {
    const gaps = targetGaps(
      { kcal: 2338, proteinG: 151.6, carbsG: 240.2, fatG: 80.4, fiberG: 30 },
      { kcal: 2350, proteinG: 170, carbsG: 230, fatG: 75 },
    );
    expect(gaps).toEqual([
      { key: 'kcal', value: 2338, target: 2350, diff: -12 },
      { key: 'proteinG', value: 152, target: 170, diff: -18 },
      { key: 'carbsG', value: 240, target: 230, diff: 10 },
      { key: 'fatG', value: 80, target: 75, diff: 5 },
    ]);
  });
});
