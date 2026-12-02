import { describe, expect, it } from 'vitest';

import { scale } from './diary';
import {
  dishWeight,
  perServing,
  rawWeight,
  recipeFood,
  recipePer100,
  recipeTotals,
  servingGrams,
  type RecipeLine,
} from './recipe';

const line = (grams: number, kcal: number, p = 0, c = 0, f = 0, fiber = 0): RecipeLine => ({
  grams,
  kcal,
  proteinG: p,
  carbsG: c,
  fatG: f,
  fiberG: fiber,
});

// A pot of chicken tinga: 500 g chicken, 300 g tomato, 100 g onion, 15 g oil.
const TINGA = [
  line(500, 825, 155, 0, 18, 0),
  line(300, 54, 2.6, 11.7, 0.6, 3.6),
  line(100, 40, 1.1, 9.3, 0.1, 1.7),
  line(15, 133, 0, 0, 15, 0),
];

describe('recipe maths', () => {
  it('adds the ingredients up', () => {
    expect(recipeTotals(TINGA)).toEqual({
      kcal: 1052,
      proteinG: 158.7,
      carbsG: 21,
      fatG: 33.7,
      fiberG: 5.3,
    });
    expect(rawWeight(TINGA)).toBe(915);
  });

  it('shares the pot out per serving: calories whole, the rest to a tenth', () => {
    expect(perServing(TINGA, 4)).toEqual({
      kcal: 263,
      proteinG: 39.7,
      carbsG: 5.3,
      fatG: 8.4,
      fiberG: 1.3,
    });
    // Nothing divides by zero: a pot of no servings is one.
    expect(perServing(TINGA, 0)).toEqual(perServing(TINGA, 1));
  });

  it('weighs the dish cooked when weighed, raw otherwise', () => {
    expect(dishWeight(TINGA, null)).toBe(915);
    expect(dishWeight(TINGA, 0)).toBe(915);
    expect(dishWeight(TINGA, 800)).toBe(800);
    expect(servingGrams(TINGA, 4, null)).toBe(228.8);
    expect(servingGrams(TINGA, 4, 800)).toBe(200);
    expect(servingGrams([], 4, null)).toBeNull();
  });

  it('labels 100 g of the dish from its weight, never moving its calories', () => {
    // Cooked down to 800 g: the same 1,052 kcal in less food.
    expect(recipePer100(TINGA, 800)?.kcal).toBe(131.5);
    expect(recipePer100(TINGA, null)?.kcal).toBe(114.97);
    expect(recipePer100([], null)).toBeNull();
  });

  it('makes the food a serving logs from, matching the serving it was cut into', () => {
    const food = recipeFood({ name: 'Tinga', servings: 4, cookedG: 800 }, TINGA)!;
    expect(food).toMatchObject({ name: 'Tinga', servingG: 200 });
    // Logging one serving of the food reads back the recipe's own serving.
    const logged = scale(food, food.servingG);
    const serving = perServing(TINGA, 4);
    expect(logged.kcal).toBe(serving.kcal);
    expect(Math.abs(logged.proteinG - serving.proteinG)).toBeLessThanOrEqual(0.1);
    // Three servings are three times one.
    expect(scale(food, food.servingG * 3).kcal).toBe(789);
    expect(recipeFood({ name: 'Empty', servings: 2, cookedG: null }, [])).toBeNull();
  });
});
