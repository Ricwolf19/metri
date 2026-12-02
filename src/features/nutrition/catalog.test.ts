import { beforeAll, describe, expect, it, vi } from 'vitest';

import { fold } from '@/lib/text';

import { catalogFood, catalogFoods, catalogFoodsFor, isCatalogId } from './catalog';
import { searchFoods, type Food } from './foods';
import { FOODS } from './foods.data';
import { portionEs } from './portions';

// Counts how often the FNDDS module is built, to hold the catalogue to loading it once and late.
const bulk = vi.hoisted(() => ({ calls: 0 }));
vi.mock('./fndds.data', async (importOriginal) => {
  const real = await importOriginal<typeof import('./fndds.data')>();
  return {
    fnddsRows: () => {
      bulk.calls += 1;
      return real.fnddsRows();
    },
  };
});

/**
 * Every slug the catalogue ever shipped before FNDDS (v1.27.0). `food_logs.foodId`, an export's
 * links and the meal ideas hold them: each must keep resolving, whatever the catalogue becomes.
 */
// prettier-ignore
const LEGACY_IDS = [
  'rice-white-raw', 'rice-white-cooked', 'rice-brown-raw', 'rice-brown-cooked', 'oats-raw',
  'pasta-raw', 'pasta-cooked', 'quinoa-raw', 'quinoa-cooked', 'bread-white', 'bread-whole',
  'tortilla-corn', 'tortilla-flour', 'potato-raw', 'potato-boiled', 'sweet-potato-raw',
  'corn-sweet', 'cornflakes', 'granola', 'chicken-breast-raw', 'chicken-breast-cooked',
  'chicken-thigh-raw', 'turkey-breast', 'beef-ground-90', 'beef-ground-80', 'beef-sirloin',
  'pork-loin', 'ham', 'bacon', 'salmon', 'tuna-canned', 'tilapia', 'shrimp', 'egg-whole',
  'egg-white', 'milk-whole', 'milk-lowfat', 'milk-skim', 'yogurt-greek', 'yogurt-plain',
  'cheese-fresco', 'cheese-panela', 'cheese-oaxaca', 'cheese-cheddar', 'cheese-mozzarella',
  'cottage', 'butter', 'cream', 'whey', 'beans-black-raw', 'beans-black-cooked',
  'beans-pinto-cooked', 'beans-refried', 'lentils-raw', 'lentils-cooked', 'chickpeas-cooked',
  'tofu', 'banana', 'apple', 'orange', 'strawberry', 'blueberry', 'mango', 'papaya', 'pineapple',
  'watermelon', 'grapes', 'lime', 'avocado', 'broccoli', 'spinach', 'lettuce', 'tomato', 'onion',
  'carrot', 'cucumber', 'bell-pepper', 'zucchini', 'nopal', 'mushroom', 'cauliflower',
  'green-beans', 'jalapeno', 'olive-oil', 'canola-oil', 'almonds', 'walnuts', 'peanuts',
  'peanut-butter', 'chia', 'flaxseed', 'sugar', 'honey', 'chocolate-dark', 'orange-juice', 'cola',
  'beer', 'salsa', 'mayonnaise', 'tortilla-chips', 'oats-cooked', 'bagel', 'asparagus', 'cabbage',
  'celery', 'eggplant', 'arugula', 'pumpkin', 'peas', 'beet', 'garlic', 'cilantro', 'kiwi',
  'cantaloupe', 'peach', 'raspberry', 'cream-cheese', 'ricotta', 'parmesan', 'gouda',
  'turkey-deli', 'salmon-smoked', 'cod', 'tuna-fresh', 'sardines', 'turkey-ground', 'pork-chop',
  'tempeh', 'edamame', 'soymilk', 'almond-milk', 'coconut-milk', 'hummus', 'soy-textured',
  'seitan', 'almond-butter', 'tahini', 'sesame', 'pumpkin-seeds', 'hemp-seeds', 'coconut-dried',
  'coconut-oil', 'maple-syrup', 'soy-sauce', 'vinegar-balsamic', 'cinnamon',
];

describe('loading', () => {
  // Runs first: nothing above has touched the catalogue yet.
  it('builds the FNDDS foods only when one is needed, and only once', () => {
    expect(catalogFood('banana')?.en).toBe('Banana');
    expect(isCatalogId('tortilla-corn')).toBe(true);
    expect(bulk.calls).toBe(0);
    expect(catalogFood('fndds-58100360')?.en).toBe('Chilaquiles');
    catalogFoods();
    catalogFoodsFor('es');
    expect(bulk.calls).toBe(1);
  });

  it('hands the search the same objects every time, so it folds their names once', () => {
    expect(catalogFoodsFor('en')).toBe(catalogFoodsFor('en'));
    expect(catalogFoodsFor('en')).not.toBe(catalogFoodsFor('es'));
  });
});

describe('catalogue integrity', () => {
  it('still resolves every slug it ever shipped', () => {
    expect(LEGACY_IDS.filter((id) => !catalogFood(id))).toEqual([]);
    expect(LEGACY_IDS.filter((id) => !isCatalogId(id))).toEqual([]);
  });

  it('is thousands of foods with unique ids', () => {
    const all = catalogFoods();
    expect(all.length).toBeGreaterThan(5000);
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
    expect(all.slice(0, FOODS.length)).toEqual(FOODS);
  });

  it('names every food in both languages', () => {
    expect(catalogFoods().filter((f) => !f.en.trim() || !f.es.trim())).toEqual([]);
  });

  it('has an energy value and plausible numbers per 100 g', () => {
    const off = catalogFoods().filter(
      (f) =>
        ![f.kcal, f.proteinG, f.carbsG, f.fatG, f.fiberG].every(
          (n) => Number.isFinite(n) && n >= 0,
        ) ||
        f.kcal > 902 ||
        f.proteinG + f.carbsG + f.fatG > 101 ||
        !(f.servingG > 0),
    );
    expect(off.map((f) => f.id)).toEqual([]);
  });

  it('leaves an unknown label value unknown, never a made-up 0', () => {
    for (const f of catalogFoods()) {
      for (const v of [f.sugarsG, f.satFatG, f.sodiumMg]) {
        expect(v === null || (Number.isFinite(v) && v >= 0)).toBe(true);
      }
    }
  });

  it('ships only household portions that read in Spanish too', () => {
    const portions = catalogFoods().flatMap((f) => f.portions.map((p) => ({ id: f.id, ...p })));
    expect(portions.length).toBeGreaterThan(10000);
    expect(portions.filter((p) => !(p.grams > 0) || portionEs(p.text) == null)).toEqual([]);
  });
});

describe('searchFoods over the whole catalogue', () => {
  let es: readonly Food[];
  let en: readonly Food[];
  beforeAll(() => {
    es = catalogFoodsFor('es');
    en = catalogFoodsFor('en');
  });
  const top = (foods: readonly Food[], q: string, n = 5) =>
    searchFoods(foods, q)
      .slice(0, n)
      .map((f) => f.name);

  // The owner's own searches, 2026-12-02: a FatSecret user types these.
  it('finds eggs for "huevos", a plural for the singular', () => {
    const names = top(es, 'huevos');
    expect(names.length).toBe(5);
    for (const name of names) expect(fold(name)).toMatch(/^huevo/);
  });

  it.each([
    ['chilaquiles', 'fndds-58100360'],
    ['pozole', 'fndds-28315150'],
    ['atole', 'fndds-92613010'],
  ])('finds "%s" first in Spanish', (q, id) => {
    expect(searchFoods(es, q)[0]?.id).toBe(id);
  });

  it('finds tamales and horchata in Spanish', () => {
    expect(fold(top(es, 'tamal')[0])).toMatch(/^tamal/);
    expect(fold(top(es, 'tamales')[0])).toMatch(/^tamal/);
    expect(top(es, 'horchata').every((n) => fold(n).includes('horchata'))).toBe(true);
  });

  it('finds egg and rice in English, the names starting with the word first', () => {
    for (const name of top(en, 'egg')) expect(fold(name)).toMatch(/^egg/);
    for (const name of top(en, 'rice')) expect(fold(name)).toMatch(/^rice/);
  });

  // A word typed is a word: "agua" listed Aguacate first, "water" Watermelon, "té" Tempeh.
  it('lists the names starting with the word whole first', () => {
    for (const name of top(es, 'agua')) expect(fold(name)).toMatch(/^agua(?![a-z])/);
    for (const name of top(en, 'water')) expect(fold(name)).toMatch(/^water(?![a-z])/);
    for (const name of top(es, 'té')) expect(fold(name)).toMatch(/^te(?![a-z])/);
  });

  it('answers in the other language after every match in the app language', () => {
    // "egg" is no Spanish word: the Spanish UI still finds the eggs, by their English name.
    const hits = searchFoods(es, 'egg');
    expect(hits.length).toBeGreaterThan(10);
    expect(fold(hits[0].alt ?? '')).toMatch(/^egg/);
    // And "huevos" in the English UI.
    expect(fold(searchFoods(en, 'huevos')[0]?.alt ?? '')).toMatch(/^huevo/);
    // A Spanish match comes before any match through the English names.
    const pan = searchFoods(es, 'pan');
    const firstAlt = pan.findIndex((f) => !fold(f.name).includes('pan'));
    expect(firstAlt === -1 || pan.slice(firstAlt).every((f) => !fold(f.name).includes('pan'))).toBe(
      true,
    );
  });

  it('reads the other language by whole words only: "pan" never brings "Spanish rice"', () => {
    expect(searchFoods(es, 'pan').some((f) => fold(f.alt ?? '').startsWith('spanish'))).toBe(false);
  });

  // A keystroke must not stall the sheet: 150 ms debounce, then this.
  it('searches five thousand foods fast enough for every keystroke', () => {
    const queries = ['h', 'hu', 'hue', 'huev', 'huevo', 'tortilla de', 'pollo asado', 'arroz', 'x'];
    searchFoods(es, 'warm');
    const start = performance.now();
    for (const q of queries) searchFoods(es, q);
    const perQuery = (performance.now() - start) / queries.length;
    expect(perQuery).toBeLessThan(50);
  });
});
