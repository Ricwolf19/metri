import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { customFoods, foodLogs, programs, users, waterLogs, type FoodLog } from '@/db/schema';
import { createTestDb } from '@/test/sqlite';

vi.mock('@/db/client', async () => ({ db: await createTestDb() }));
vi.mock('@/lib/crypto', () => ({ randomId: () => crypto.randomUUID() }));

const { db } = await import('@/db/client');
const { diaryRows, importFoodFile, previewFoodImport, waterRows } =
  await import('./food-data.repo');
const { readFoodFile } = await import('./food-import');
const { diaryCsv } = await import('./food-csv');
const { buildExport } = await import('@/features/plan/export-data');

const A = 'u-a';
const B = 'u-b';
const TODAY = '2026-11-29';

const fileOf = (text: string) => {
  const result = readFoodFile(text, TODAY);
  if (!result.ok) throw new Error(`expected a file, got ${result.reason}`);
  return result.file;
};

const diaryOf = (userId: string) =>
  db.select().from(foodLogs).where(eq(foodLogs.userId, userId)).all();

/** What an entry says, without its ids and stamps. */
const eaten = (rows: FoodLog[]) =>
  rows
    .map(({ date, meal, name, grams, kcal, proteinG, carbsG, fatG, fiberG }) =>
      [date, meal, name, grams, kcal, proteinG, carbsG, fatG, fiberG].join('|'),
    )
    .sort();

const CSV = [
  'date,meal,food,grams,kcal,protein_g,carbs_g,fat_g',
  '2026-03-02,breakfast,Oats,60,227,8,40,4',
  '2026-03-02,breakfast,Oats,60,227,8,40,4',
  '2026-03-03,lunch,"Rice, white",150,195,4,42,0.4',
].join('\n');

const drunkBy = (userId: string) =>
  db
    .select({ date: waterLogs.date, ml: waterLogs.ml })
    .from(waterLogs)
    .where(eq(waterLogs.userId, userId))
    .all()
    .map((w) => `${w.date}|${w.ml}`)
    .sort();

beforeEach(() => {
  db.delete(foodLogs).run();
  db.delete(waterLogs).run();
  db.delete(customFoods).run();
  db.delete(programs).run();
  db.delete(users).run();
  db.insert(users)
    .values([
      { id: A, email: null, authKind: 'local' },
      { id: B, email: null, authKind: 'local' },
    ])
    .run();
});

describe('importFoodFile', () => {
  it('writes snapshots like a quick add: fresh ids, the importer as owner, stamped for sync', () => {
    const before = Date.now();

    expect(importFoodFile(A, fileOf(CSV))).toEqual({ added: 3, skipped: 0, foods: 0, water: 0 });

    const rows = diaryOf(A);
    expect(rows).toHaveLength(3);
    expect(new Set(rows.map((r) => r.id)).size).toBe(3);
    expect(rows.every((r) => r.foodId === null && r.userId === A)).toBe(true);
    expect(rows.every((r) => r.updatedAt.getTime() >= before)).toBe(true);
    // History sits on its own day, in the file's order.
    const byName = (name: string) => rows.filter((r) => r.name === name);
    expect(byName('Rice, white')[0].createdAt.getTime()).toBeGreaterThan(
      Math.max(...byName('Oats').map((r) => r.createdAt.getTime())),
    );
    expect(new Date(byName('Oats')[0].createdAt).getDate()).toBe(2);
  });

  it('adds nothing on a second import of the same file', () => {
    importFoodFile(A, fileOf(CSV));
    expect(importFoodFile(A, fileOf(CSV))).toEqual({ added: 0, skipped: 3, foods: 0, water: 0 });
    expect(diaryOf(A)).toHaveLength(3);
  });

  it("checks against the importer's own diary only", () => {
    importFoodFile(A, fileOf(CSV));
    expect(importFoodFile(B, fileOf(CSV))).toMatchObject({ added: 3, skipped: 0 });
  });

  it('previews the numbers it then writes, writing nothing itself', () => {
    importFoodFile(A, fileOf('date,meal,food,grams,kcal\n2026-03-02,breakfast,Oats,60,227'));
    const file = fileOf(CSV);

    const preview = previewFoodImport(A, file);

    expect([preview.entries.length, preview.skipped]).toEqual([2, 1]);
    expect(diaryOf(A)).toHaveLength(1);
    expect(importFoodFile(A, file)).toMatchObject({ added: 2, skipped: 1 });
  });
});

describe('the diary out and back in', () => {
  it('round-trips the CSV export into another lifter, and a repeat adds nothing', () => {
    importFoodFile(A, fileOf(CSV));
    const csv = diaryCsv(diaryRows(A));

    expect(importFoodFile(B, fileOf(csv))).toEqual({ added: 3, skipped: 0, foods: 0, water: 0 });
    expect(eaten(diaryOf(B))).toEqual(eaten(diaryOf(A)));
    expect(importFoodFile(B, fileOf(csv))).toMatchObject({ added: 0, skipped: 3 });
  });

  it('writes the CSV by day, then meal, Other last', () => {
    db.insert(foodLogs)
      .values([
        { id: '1', userId: A, date: '2026-03-03', meal: 'breakfast', name: 'Next day', kcal: 1 },
        { id: '4', userId: A, date: '2026-03-02', meal: 'other', name: 'Shake', kcal: 1 },
        { id: '2', userId: A, date: '2026-03-02', meal: 'snack', name: 'Snack', kcal: 1 },
        { id: '3', userId: A, date: '2026-03-02', meal: 'breakfast', name: 'Breakfast', kcal: 1 },
      ])
      .run();
    expect(diaryRows(A).map((r) => r.name)).toEqual(['Breakfast', 'Snack', 'Shake', 'Next day']);
  });

  it('round-trips the water through the CSV, and a repeat adds nothing', () => {
    const file = fileOf('date,meal,food,kcal,water_ml\n2026-03-02,,,,500\n2026-03-02,,,,500');
    expect(importFoodFile(A, file)).toEqual({ added: 0, skipped: 0, foods: 0, water: 2 });

    const csv = diaryCsv(diaryRows(A), waterRows(A));
    expect(importFoodFile(B, fileOf(csv))).toEqual({ added: 0, skipped: 0, foods: 0, water: 2 });
    expect(drunkBy(B)).toEqual(['2026-03-02|500', '2026-03-02|500']);
    expect(importFoodFile(B, fileOf(csv))).toEqual({ added: 0, skipped: 2, foods: 0, water: 0 });
  });

  it('round-trips the water through the JSON export, owned and stamped by the importer', () => {
    db.insert(waterLogs)
      .values({ id: 'w', userId: A, date: '2026-03-02', ml: 330, updatedAt: new Date(0) })
      .run();
    const json = JSON.stringify(buildExport(A, 'food'));

    expect(importFoodFile(B, fileOf(json))).toMatchObject({ water: 1 });
    const [drink] = db.select().from(waterLogs).where(eq(waterLogs.userId, B)).all();
    expect(drink).toMatchObject({ date: '2026-03-02', ml: 330 });
    expect(drink.id).not.toBe('w');
    expect(drink.updatedAt.getTime()).toBeGreaterThan(0);
  });

  it("round-trips the JSON export with the lifter's own foods, never doubling them", () => {
    db.insert(customFoods)
      .values({
        id: 'bar',
        userId: A,
        name: 'Protein bar',
        kcal: 350,
        proteinG: 30,
        carbsG: 40,
        fatG: 9,
        fiberG: 5,
        servingG: 60,
      })
      .run();
    db.insert(foodLogs)
      .values({
        id: 'l',
        userId: A,
        date: '2026-03-02',
        meal: 'snack',
        foodId: 'bar',
        name: 'Protein bar',
        grams: 60,
        kcal: 210,
        proteinG: 18,
        carbsG: 24,
        fatG: 5.4,
        fiberG: 3,
      })
      .run();
    const json = JSON.stringify(buildExport(A, 'food'));

    expect(importFoodFile(B, fileOf(json))).toEqual({ added: 1, skipped: 0, foods: 1, water: 0 });
    const [food] = db.select().from(customFoods).where(eq(customFoods.userId, B)).all();
    expect(food).toMatchObject({ name: 'Protein bar', servingG: 60 });
    expect(food.id).not.toBe('bar');
    expect(diaryOf(B)[0].foodId).toBe(food.id);

    expect(importFoodFile(B, fileOf(json))).toEqual({ added: 0, skipped: 1, foods: 0, water: 0 });
    expect(db.select().from(customFoods).where(eq(customFoods.userId, B)).all()).toHaveLength(1);
  });

  // `/food/new` trims a name but keeps its inner spaces; the file reads them collapsed.
  it("adds nothing back to the lifter's own diary, a food typed with two spaces included", () => {
    db.insert(customFoods)
      .values({ id: 'bar', userId: A, name: 'Protein  bar', kcal: 350, servingG: 60 })
      .run();
    db.insert(foodLogs)
      .values({
        id: 'l',
        userId: A,
        date: '2026-03-02',
        meal: 'snack',
        foodId: 'bar',
        name: 'Protein  bar',
        grams: 60,
        kcal: 210,
      })
      .run();

    const json = JSON.stringify(buildExport(A, 'food'));
    expect(importFoodFile(A, fileOf(json))).toEqual({ added: 0, skipped: 1, foods: 0, water: 0 });
    expect(db.select().from(customFoods).where(eq(customFoods.userId, A)).all()).toHaveLength(1);
  });

  it('reads only the food of a full backup', () => {
    db.insert(programs).values({ id: 'p', name: 'Mine', isCustom: true, userId: A }).run();
    db.insert(foodLogs)
      .values({ id: 'l', userId: A, date: '2026-03-02', meal: 'lunch', name: 'Rice', kcal: 195 })
      .run();

    expect(importFoodFile(B, fileOf(JSON.stringify(buildExport(A))))).toMatchObject({ added: 1 });
    expect(db.select().from(programs).where(eq(programs.userId, B)).all()).toEqual([]);
  });
});
