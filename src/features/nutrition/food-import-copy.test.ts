import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';
import { en } from '@/i18n/en';
import { interpolate } from '@/i18n/interpolate';
import type { NumberStyle } from '@/lib/number-format';

import type { FileFood, FoodEntry, FoodFile, FoodImportPlan } from './food-import';
import { foodImportSummary } from './food-import-copy';

/** The English copy in `style`, with dates bracketed so a test sees which key was named. */
const copyIn = (style: NumberStyle) => {
  const t: TFunction = (key, vars) => interpolate(en[key], vars, style);
  return { t, dateKey: (key: string) => `[${key}]`, style };
};
const copy = copyIn('comma-point');

const entry = (date: string): FoodEntry => ({
  row: 2,
  date,
  meal: 'lunch',
  name: 'Rice',
  grams: 150,
  kcal: 195,
  proteinG: 4.1,
  carbsG: 42.3,
  fatG: 0.4,
  fiberG: 0.6,
  foodId: null,
});
const BAR: FileFood = {
  id: 'f',
  name: 'Bar',
  kcal: 380,
  proteinG: 30,
  carbsG: 40,
  fatG: 10,
  fiberG: 0,
  servingG: 60,
};

const file = (over: Partial<FoodFile> = {}): FoodFile => ({
  entries: [],
  invalidRows: [],
  foods: [],
  water: [],
  recipes: [],
  meals: [],
  favorites: [],
  ...over,
});
const plan = (over: Partial<FoodImportPlan> = {}): FoodImportPlan => ({
  entries: [],
  skipped: 0,
  foods: [],
  water: [],
  waterSkipped: 0,
  recipes: [],
  meals: [],
  favorites: [],
  ...over,
});

describe('foodImportSummary', () => {
  it('names the new entries and the days they land on, oldest first', () => {
    const entries = [entry('2026-03-03'), entry('2026-03-02')];
    expect(foodImportSummary(plan({ entries }), file({ entries }), copy)).toBe(
      'New entries: 2\nFrom [2026-03-02] to [2026-03-03]',
    );
  });

  it('names a single day as that day', () => {
    const entries = [entry('2026-03-02'), entry('2026-03-02')];
    expect(foodImportSummary(plan({ entries }), file({ entries }), copy)).toBe(
      'New entries: 2\nOn [2026-03-02]',
    );
  });

  it("counts what the diary already holds and the lifter's own foods it adds", () => {
    const summary = foodImportSummary(plan({ skipped: 3, foods: [BAR] }), file(), copy);
    expect(summary).toBe('Already in your diary, skipped: 3\nYour own foods added: 1');
  });

  it('names the rows it cannot read, a run as one span, then what a row needs', () => {
    const summary = foodImportSummary(plan(), file({ invalidRows: [17, 4, 9, 10, 11, 12] }), copy);
    expect(summary).toBe(`Rows that can't be read: 4, 9–12, 17\n\n${en['foodData.badRowsHint']}`);
  });

  it('counts the rows past six spans instead of listing them', () => {
    const summary = foodImportSummary(
      plan(),
      file({ invalidRows: [2, 4, 6, 8, 10, 12, 14, 15] }),
      copy,
    );
    expect(summary.split('\n')[0]).toBe("Rows that can't be read: 2, 4, 6, 8, 10, 12 and 2 more");
  });

  // A count is grouped and a row is not: row 1200 is the spreadsheet's own number.
  it("writes the counts in the lifter's style, the rows as the spreadsheet numbers them", () => {
    const summary = foodImportSummary(
      plan({ skipped: 1200 }),
      file({ invalidRows: [4, 1200] }),
      copyIn('point-comma'),
    );
    expect(summary.split('\n').slice(0, 2)).toEqual([
      'Already in your diary, skipped: 1.200',
      "Rows that can't be read: 4; 1200",
    ]);
  });

  it('says nothing when there is nothing to say', () => {
    expect(foodImportSummary(plan(), file(), copy)).toBe('');
  });
});
