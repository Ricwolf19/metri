import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  customFoods,
  foodFavorites,
  foodLogs,
  recipeItems,
  recipes,
  savedMealItems,
  savedMeals,
  syncDeletions,
  type FoodLog,
} from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { copyEntries } = await import('./food-copy.repo');
const { favoriteQuery, favoritesQuery, setFavorite } = await import('./favorites.repo');
const { createSavedMeal, deleteSavedMeal, lineOf, savedMealItemsQuery, updateSavedMeal } =
  await import('./saved-meals.repo');
const { deleteRecipe, recipeItemsQuery, saveRecipe } = await import('./recipes.repo');
const { addEntry } = await import('./food-log.repo');

const A = 'u-a';
const B = 'u-b';

const entry = (over: Partial<FoodLog> = {}) =>
  addEntry(A, {
    date: '2026-12-01',
    meal: 'breakfast',
    foodId: 'oats-rolled',
    name: 'Rolled oats',
    grams: 60,
    kcal: 227,
    proteinG: 8,
    carbsG: 40,
    fatG: 4,
    fiberG: 6,
    ...over,
  });

const diaryOn = (date: string) =>
  db
    .select()
    .from(foodLogs)
    .where(eq(foodLogs.date, date))
    .all()
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

beforeEach(() => {
  for (const table of [
    foodLogs,
    foodFavorites,
    savedMeals,
    savedMealItems,
    recipes,
    recipeItems,
    customFoods,
    syncDeletions,
  ]) {
    db.delete(table).run();
  }
});

describe('copyEntries', () => {
  it('copies an entry to several days, into its own meal, as new rows', () => {
    const source = entry();
    expect(copyEntries(A, [source], ['2026-12-03', '2026-12-02'])).toBe(2);

    for (const date of ['2026-12-02', '2026-12-03']) {
      const [copy] = diaryOn(date);
      expect(copy).toMatchObject({
        userId: A,
        meal: 'breakfast',
        foodId: 'oats-rolled',
        grams: 60,
        kcal: 227,
        fiberG: 6,
      });
      expect(copy.id).not.toBe(source.id);
    }
    // The source stays where it was.
    expect(diaryOn('2026-12-01')).toHaveLength(1);
  });

  it('keeps a meal and a day in the order they were logged, each in its meal', () => {
    const day = [
      entry({ name: 'Oats' }),
      entry({ name: 'Milk', foodId: null, grams: null }),
      entry({ meal: 'lunch', name: 'Rice' }),
    ];
    copyEntries(A, day, ['2026-12-02']);
    expect(diaryOn('2026-12-02').map((e) => [e.meal, e.name, e.grams])).toEqual([
      ['breakfast', 'Oats', 60],
      ['breakfast', 'Milk', null],
      ['lunch', 'Rice', 60],
    ]);
  });

  it('writes nothing for no days or no entries, and a day picked twice once', () => {
    expect(copyEntries(A, [entry()], [])).toBe(0);
    expect(copyEntries(A, [], ['2026-12-02'])).toBe(0);
    expect(copyEntries(A, [entry()], ['2026-12-02', '2026-12-02'])).toBe(1);
  });
});

describe('favourites', () => {
  it('stars a food once, per lifter, newest first, and unstars it', () => {
    setFavorite(A, 'oats-rolled', true);
    setFavorite(A, 'oats-rolled', true);
    setFavorite(A, 'rice-white-cooked', true);
    setFavorite(B, 'banana', true);

    expect(
      favoritesQuery(A)
        .all()
        .map((f) => f.foodId),
    ).toHaveLength(2);
    expect(favoriteQuery(A, 'oats-rolled').all()).toHaveLength(1);
    expect(favoriteQuery(A, 'banana').all()).toHaveLength(0);

    setFavorite(A, 'oats-rolled', false);
    expect(
      favoritesQuery(A)
        .all()
        .map((f) => f.foodId),
    ).toEqual(['rice-white-cooked']);
    // Local only: an unstar leaves no tombstone for sync.
    expect(db.select().from(syncDeletions).all()).toEqual([]);
  });
});

describe('saved meals', () => {
  it('saves a meal with its foods as logged, edits it whole, and deletes it alone', () => {
    const logged = [entry({ name: 'Oats' }), entry({ name: 'Coffee', grams: null, kcal: 5 })];
    const id = createSavedMeal(A, 'My breakfast', logged);

    const items = () => savedMealItemsQuery(A).all();
    expect(items().map(lineOf)).toEqual(
      logged.map((e) => ({
        foodId: e.foodId,
        name: e.name,
        grams: e.grams,
        kcal: e.kcal,
        proteinG: e.proteinG,
        carbsG: e.carbsG,
        fatG: e.fatG,
        fiberG: e.fiberG,
      })),
    );

    updateSavedMeal(A, id, 'Light breakfast', [{ ...lineOf(items()[1]) }]);
    expect(db.select().from(savedMeals).all()).toMatchObject([{ name: 'Light breakfast' }]);
    expect(items().map((i) => i.name)).toEqual(['Coffee']);

    deleteSavedMeal(id);
    expect(db.select().from(savedMeals).all()).toEqual([]);
    expect(items()).toEqual([]);
    // What was logged from the diary is untouched.
    expect(diaryOn('2026-12-01')).toHaveLength(2);
  });
});

describe('recipes', () => {
  const INGREDIENTS = [
    {
      foodId: null,
      name: 'Chicken',
      grams: 500,
      kcal: 825,
      proteinG: 155,
      carbsG: 0,
      fatG: 18,
      fiberG: 0,
    },
    {
      foodId: 'oil',
      name: 'Oil',
      grams: 15,
      kcal: 133,
      proteinG: 0,
      carbsG: 0,
      fatG: 15,
      fiberG: 0,
    },
  ];

  it('logs through an own food it writes from the ingredients', () => {
    const id = saveRecipe(A, null, {
      name: 'Tinga',
      servings: 4,
      cookedG: 400,
      items: INGREDIENTS,
    });
    const [recipe] = db.select().from(recipes).all();
    expect(recipe).toMatchObject({ id, userId: A, name: 'Tinga', servings: 4, cookedG: 400 });
    const [food] = db.select().from(customFoods).all();
    // 958 kcal in a 400 g pot: 239.5 per 100 g, a serving of 100 g.
    expect(food).toMatchObject({ id: recipe.foodId, userId: A, name: 'Tinga', servingG: 100 });
    expect(food.kcal).toBe(239.5);
    expect(
      recipeItemsQuery(A, id)
        .all()
        .map((i) => i.name),
    ).toEqual(['Chicken', 'Oil']);
  });

  it('rewrites its food and ingredients on every save, keeping the same food', () => {
    const id = saveRecipe(A, null, {
      name: 'Tinga',
      servings: 4,
      cookedG: null,
      items: INGREDIENTS,
    });
    const [before] = db.select().from(customFoods).all();
    saveRecipe(A, id, {
      name: 'Chicken tinga',
      servings: 2,
      cookedG: null,
      items: INGREDIENTS.slice(0, 1),
    });

    const foods = db.select().from(customFoods).all();
    expect(foods).toHaveLength(1);
    expect(foods[0]).toMatchObject({
      id: before.id,
      name: 'Chicken tinga',
      servingG: 250,
      kcal: 165,
    });
    expect(recipeItemsQuery(A, id).all()).toHaveLength(1);
  });

  it('makes its food again when that food was deleted', () => {
    const id = saveRecipe(A, null, {
      name: 'Tinga',
      servings: 4,
      cookedG: null,
      items: INGREDIENTS,
    });
    db.delete(customFoods).run();
    saveRecipe(A, id, { name: 'Tinga', servings: 4, cookedG: null, items: INGREDIENTS });
    const [food] = db.select().from(customFoods).all();
    expect(db.select().from(recipes).all()[0].foodId).toBe(food.id);
  });

  it("deletes the recipe with its food and the food's star, recording the food's deletion", () => {
    const id = saveRecipe(A, null, {
      name: 'Tinga',
      servings: 4,
      cookedG: null,
      items: INGREDIENTS,
    });
    const [{ foodId }] = db.select().from(recipes).all();
    setFavorite(A, foodId!, true);
    const logged = entry({ foodId, name: 'Tinga' });

    deleteRecipe(A, id);
    expect(db.select().from(recipes).all()).toEqual([]);
    expect(db.select().from(recipeItems).all()).toEqual([]);
    expect(db.select().from(customFoods).all()).toEqual([]);
    expect(db.select().from(foodFavorites).all()).toEqual([]);
    // The own food is synced: its delete is a tombstone. The recipe tables are local only.
    expect(
      db
        .select()
        .from(syncDeletions)
        .all()
        .map((d) => [d.tableName, d.rowId]),
    ).toEqual([['custom_foods', foodId]]);
    // What was eaten stays eaten.
    expect(diaryOn('2026-12-01').map((e) => e.id)).toEqual([logged.id]);
  });

  it("never touches another lifter's recipe", () => {
    const id = saveRecipe(B, null, {
      name: 'Theirs',
      servings: 1,
      cookedG: null,
      items: INGREDIENTS,
    });
    deleteRecipe(A, id);
    expect(db.select().from(recipes).all()).toHaveLength(1);
  });
});
