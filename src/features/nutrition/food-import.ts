import type { CustomFood, Meal } from '@/db/schema';
import { validateImport } from '@/features/plan/validate-import';
import { listSeparator, type NumberStyle } from '@/lib/number-format';
import { fold } from '@/lib/text';

import { canonicalCode } from './barcode';
import { isCatalogId } from './catalog';
import { copyBounds } from './copy-days';
import {
  columnOf,
  headerKey,
  readCsv,
  REQUIRED_COLUMNS,
  WATER_COLUMNS,
  type FoodCsvColumn,
} from './food-csv';
import { packagedProductById } from './packaged';
import { RECIPE_LIMIT } from './recipe';
import { MAX_WATER_ML } from './water';

/**
 * A food history file, from its text to what an import would write — pure, so the
 * Nutrition tab (and anything that later helps a lifter fill one) reads every file
 * the same way. Three shapes come in: the CSV (`food-csv.ts`), a plain JSON list of
 * entries with the CSV's keys (what an assistant writes most easily), and a metri
 * export (any version `validateImport` accepts: a full backup or the diary's own
 * file), of which only the food tables are read.
 *
 * Every row is untrusted: a real day no later than a copy may land (a month ahead,
 * `copyBounds`: one's own planned days come back), a known meal, a name, and
 * finite numbers under caps no real diary reaches. A row that fails is named by
 * its number, never imported, never fatal to the rest.
 *
 * Water comes in the same files: a row whose `water_ml` holds an amount and that names no
 * food (or names water itself) and no energy is one drink; a row that fills both a food's
 * calories and `water_ml` cannot be read, since it would be one or the other by a guess.
 *
 * A fourth shape brings the lifter's own foods and recipes (2026-12-02, `FOODS_FILE_VERSION`):
 * `{ "metri": "foods", "version": 1, "foods": [...], "recipes": [...] }`, what the "foods and
 * recipes" prompt (`foods-prompt.ts`) has an assistant write from a recipe or a list of
 * products. A food is per 100 g with its serving (`kcal_100g`, `protein_100g`, `carbs_100g`,
 * `fat_100g`, `fiber_100g`, `serving_g`); a recipe is its `name`, `servings`, an optional
 * `cooked_g` and its `ingredients`, each a `food` with its `grams` and the totals of that amount
 * (the CSV's keys). A metri export (v11) carries the same, and the saved meals and favourites.
 */

/** The foods and recipes file this build reads; a higher `version` is a newer metri's. */
export const FOODS_FILE_VERSION = 1;

/** Past these, a row is a broken file rather than a big meal. */
const LIMIT = {
  name: 120,
  grams: 10_000,
  kcal: 10_000,
  macro: 1_000,
  waterMl: MAX_WATER_ML,
} as const;

/** No diary predates it: an earlier year is a typo ("0026-03-02"), not history. */
const FIRST_YEAR = 1900;

export type FoodEntry = {
  /** Its place in the file, 1-based: the spreadsheet's row (header = 1), or the entry's
   * place in a JSON list. What the confirm names when a row cannot be read. */
  row: number;
  date: string;
  meal: Meal;
  name: string;
  /** NULL when the file gives none, like a quick add. */
  grams: number | null;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  /** A metri export's link — a catalogue slug or one of the file's own foods; null
   * otherwise, so the entry is a snapshot like a quick add. */
  foodId: string | null;
};

/** One of the lifter's own foods, as a metri export carries it (per 100 g). */
export type FileFood = Pick<
  CustomFood,
  'id' | 'name' | 'kcal' | 'proteinG' | 'carbsG' | 'fatG' | 'fiberG' | 'servingG'
>;

/** One drink, as `water_logs` stores it. */
export type WaterEntry = {
  /** Its place in the file, as a food entry's. */
  row: number;
  date: string;
  /** Whole millilitres. */
  ml: number;
};

/** A package code on one of the file's own foods (a metri export's `foodBarcodes`, v10). */
type FileCode = { code: string; foodId: string };

/** A food of a recipe or a saved meal as a file carries it: its totals at its amount. */
export type FileLine = Omit<FoodEntry, 'row' | 'date' | 'meal'>;

/** A recipe as a file carries it: every ingredient weighed. */
export type FileRecipe = {
  /** Its place in the file, as an entry's. */
  row: number;
  name: string;
  servings: number;
  cookedG: number | null;
  /** The file's own food it was logged through (an export's); null to make one. */
  foodId: string | null;
  items: (FileLine & { grams: number })[];
};

/** A saved meal as a metri export carries it. */
export type FileSavedMeal = { row: number; name: string; items: FileLine[] };

export type FoodFile = {
  entries: FoodEntry[];
  /** Rows that hold something but cannot be read, by number. */
  invalidRows: number[];
  foods: FileFood[];
  water: WaterEntry[];
  /** Only a metri export carries them; absent reads as none. */
  codes?: FileCode[];
  recipes: FileRecipe[];
  meals: FileSavedMeal[];
  /** Starred foods: catalogue slugs or the file's own foods' ids. */
  favorites: string[];
};

export type FoodRead =
  { ok: true; file: FoodFile } | { ok: false; reason: 'unreadable' | 'columns' | 'version' };

// English and Spanish, folded — the app's own labels and the usual synonyms. A Map: a cell
// reading `constructor` must not find Object's own.
const MEAL_WORDS = new Map<string, Meal>([
  ['breakfast', 'breakfast'],
  ['desayuno', 'breakfast'],
  ['lunch', 'lunch'],
  ['comida', 'lunch'],
  ['almuerzo', 'lunch'],
  ['dinner', 'dinner'],
  ['supper', 'dinner'],
  ['cena', 'dinner'],
  ['snack', 'snack'],
  ['snacks', 'snack'],
  ['colacion', 'snack'],
  ['colaciones', 'snack'],
  ['merienda', 'snack'],
  ['tentempie', 'snack'],
  ['refrigerio', 'snack'],
  ['other', 'other'],
  ['others', 'other'],
  ['otro', 'other'],
  ['otros', 'other'],
  ['otra', 'other'],
  ['otras', 'other'],
]);

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * A real calendar day as 'YYYY-MM-DD', no later than the last day a copy may land on from
 * `today` (`copyBounds`): a diary copied ahead exports its planned days, and its round trip must
 * not read them as unreadable rows. Null otherwise.
 */
const dayOf = (raw: unknown, today: string): string | null => {
  if (typeof raw !== 'string') return null;
  const key = raw.trim();
  const m = DAY.exec(key);
  if (!m) return null;
  const [y, month, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = new Date(Date.UTC(y, month - 1, d));
  const real = day.getUTCFullYear() === y && day.getUTCMonth() === month - 1;
  const last = copyBounds(today).to;
  return real && day.getUTCDate() === d && y >= FIRST_YEAR && key <= last ? key : null;
};

/**
 * A number as a spreadsheet writes it: `12.5`, or `12,5` from a decimal-comma locale;
 * with both marks the last one is the decimal ("1.250,5", "1,250.5"). Absent → null;
 * anything else (text, a sign, an exponent) → NaN.
 */
const amount = (raw: unknown): number | null => {
  if (raw == null) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  if (typeof raw !== 'string') return NaN;
  let s = raw.trim();
  if (!s) return null;
  const dot = s.lastIndexOf('.');
  const comma = s.lastIndexOf(',');
  if (dot >= 0 && comma >= 0) {
    s = dot > comma ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  } else if (comma >= 0) s = s.replace(',', '.');
  return /^(\d+(\.\d*)?|\.\d+)$/.test(s) ? Number(s) : NaN;
};

const within = (n: number | null, max: number): n is number => n != null && n >= 0 && n <= max;

const round1 = (n: number): number => Math.round(n * 10) / 10;

const nameOf = (raw: unknown): string | null => {
  if (typeof raw !== 'string') return null;
  const name = raw.trim().replace(/\s+/g, ' ');
  return name && name.length <= LIMIT.name ? name : null;
};

type RawEntry = Partial<Record<FoodCsvColumn, unknown>>;

/** A JSON object's keys read like the CSV's headers (`protein_g`, `proteína`, `proteinG`). */
const rawOf = (item: Record<string, unknown>): RawEntry => {
  const raw: RawEntry = {};
  for (const [key, value] of Object.entries(item)) {
    const column = columnOf(key);
    if (column && !(column in raw)) raw[column] = value;
  }
  return raw;
};

/** What was eaten, checked and stored the way a quick add would store it (kcal whole, the rest
 * to 0.1 g); null when anything present is wrong or a required value is missing. */
const toLine = (raw: RawEntry, foodId: string | null): FileLine | null => {
  const name = nameOf(raw.food);
  const kcal = amount(raw.kcal);
  const grams = amount(raw.grams);
  const [proteinG, carbsG, fatG, fiberG] = [raw.protein_g, raw.carbs_g, raw.fat_g, raw.fiber_g]
    .map((v) => amount(v) ?? 0)
    .map(round1);
  if (!name || !within(kcal, LIMIT.kcal)) return null;
  // Zero grams is no weight given; anything else must be a real amount.
  if (grams != null && grams !== 0 && !within(grams, LIMIT.grams)) return null;
  if (![proteinG, carbsG, fatG, fiberG].every((g) => within(g, LIMIT.macro))) return null;
  return {
    name,
    grams: (grams && round1(grams)) || null,
    kcal: Math.round(kcal),
    proteinG,
    carbsG,
    fatG,
    fiberG,
    foodId,
  };
};

/** One row: a real day, a known meal, and what was eaten. */
const toEntry = (
  raw: RawEntry,
  row: number,
  today: string,
  foodId: string | null,
): FoodEntry | null => {
  const date = dayOf(raw.date, today);
  const meal = typeof raw.meal === 'string' ? MEAL_WORDS.get(fold(raw.meal).trim()) : undefined;
  const line = toLine(raw, foodId);
  return date && meal && line ? { row, date, meal, ...line } : null;
};

/** What a water row may name as its food: nothing, or water itself. */
const WATER_NAMES = new Set(['water', 'agua']);

/** Holds a number other than zero — or something that is not a number at all. */
const someAmount = (v: unknown): boolean => {
  const n = amount(v);
  return n != null && n !== 0;
};

/**
 * A row's water: undefined when the row gives none (it is a food row), null when it gives
 * water but cannot be read as one drink — a food's calories beside it, a name other than
 * water, a day or an amount that does not hold.
 */
const toWater = (raw: RawEntry, row: number, today: string): WaterEntry | null | undefined => {
  // A zero is no water, as a zero macro is no macro: a spreadsheet (or an assistant) that
  // fills every food row's `water_ml` with 0 refused each of those foods as both.
  if (!someAmount(raw.water_ml)) return undefined;
  const name = typeof raw.food === 'string' ? fold(raw.food).trim() : '';
  const nutrients = [raw.kcal, raw.protein_g, raw.carbs_g, raw.fat_g, raw.fiber_g];
  if ((name && !WATER_NAMES.has(name)) || nutrients.some(someAmount)) return null;
  const date = dayOf(raw.date, today);
  const ml = amount(raw.water_ml);
  if (!date || ml == null || !(ml >= 1) || ml > LIMIT.waterMl) return null;
  return { row, date, ml: Math.round(ml) };
};

/** One row of a CSV or a plain list into the file: an entry, a drink, or a row that cannot be read. */
const addRow = (file: FoodFile, raw: RawEntry, row: number, today: string): void => {
  const water = toWater(raw, row, today);
  if (water) file.water.push(water);
  else if (water === null) file.invalidRows.push(row);
  else {
    const entry = toEntry(raw, row, today, null);
    if (entry) file.entries.push(entry);
    else file.invalidRows.push(row);
  }
};

const emptyFile = (): FoodFile => ({
  entries: [],
  invalidRows: [],
  foods: [],
  water: [],
  recipes: [],
  meals: [],
  favorites: [],
});

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const fromCsv = (text: string, today: string): FoodRead => {
  const records = readCsv(text);
  const isBlank = (fields: string[]) => fields.every((f) => f.trim() === '');
  const headerAt = records.findIndex((r) => !isBlank(r.fields));
  if (headerAt < 0) return { ok: true, file: emptyFile() };
  const columns = records[headerAt].fields.map(columnOf);
  const holds = (needed: readonly FoodCsvColumn[]) => needed.every((c) => columns.includes(c));
  if (!holds(REQUIRED_COLUMNS) && !holds(WATER_COLUMNS)) return { ok: false, reason: 'columns' };

  const file = emptyFile();
  for (const record of records.slice(headerAt + 1)) {
    if (isBlank(record.fields)) continue;
    const raw: RawEntry = {};
    columns.forEach((column, i) => {
      if (column && !(column in raw)) raw[column] = record.fields[i];
    });
    addRow(file, raw, record.row, today);
  }
  return { ok: true, file };
};

/** A plain list: each entry's keys read like the CSV's headers (`protein_g`, `proteína`, `proteinG`). */
const fromList = (items: unknown[], today: string): FoodFile => {
  const file = emptyFile();
  items.forEach((item, i) => {
    if (!isObject(item)) {
      file.invalidRows.push(i + 1);
      return;
    }
    addRow(file, rawOf(item), i + 1, today);
  });
  return file;
};

const toFood = (item: unknown): FileFood | null => {
  if (!isObject(item) || typeof item.id !== 'string' || !item.id) return null;
  const name = nameOf(item.name);
  const kcal = amount(item.kcal);
  const macros = [item.proteinG, item.carbsG, item.fatG, item.fiberG].map((v) => amount(v) ?? 0);
  const serving = amount(item.servingG);
  if (!name || !within(kcal, LIMIT.kcal) || !macros.every((g) => within(g, LIMIT.macro))) {
    return null;
  }
  if (serving != null && serving !== 0 && !within(serving, LIMIT.grams)) return null;
  const [proteinG, carbsG, fatG, fiberG] = macros;
  return { id: item.id, name, kcal, proteinG, carbsG, fatG, fiberG, servingG: serving || 100 };
};

/** The keys a food's serving goes by in the foods file. */
const SERVING_KEYS = new Set([
  'serving',
  'serving_g',
  'serving_size',
  'serving_size_g',
  'porcion',
  'porcion_g',
]);

/** A food of the foods file: per 100 g, its keys as a label says them (`kcal_100g`,
 * `protein_100g`…; a plain `kcal` reads the same), with its `serving_g`. */
const toFileFood = (item: unknown, row: number): FileFood | null => {
  if (!isObject(item)) return null;
  const per: RawEntry = {};
  let serving: unknown;
  for (const [key, value] of Object.entries(item)) {
    const k = headerKey(key).replace(/_?(per_?)?100_?g$/, '');
    if (SERVING_KEYS.has(k)) serving ??= value;
    const column = columnOf(k);
    if (column && !(column in per)) per[column] = value;
  }
  return toFood({
    id: `file-food-${row}`,
    name: per.food,
    kcal: per.kcal,
    proteinG: per.protein_g,
    carbsG: per.carbs_g,
    fatG: per.fat_g,
    fiberG: per.fiber_g,
    servingG: serving,
  });
};

/** A link to a catalogue food, a scanned product the extract still lists (`off:<code>`) or one
 * of the file's own foods; anything else (a food deleted before the export) drops. */
const linkOf = (link: unknown, known: ReadonlySet<string>): string | null =>
  typeof link === 'string' &&
  (known.has(link) || isCatalogId(link) || packagedProductById(link) != null)
    ? link
    : null;

/** A recipe: a name, its servings, an optional cooked weight and every ingredient weighed — one
 * ingredient that cannot be read sinks the recipe, which would be wrong without it. */
const toRecipe = (
  fields: { name: unknown; servings: unknown; cookedG: unknown; foodId: string | null },
  lines: readonly unknown[],
  row: number,
  known: ReadonlySet<string>,
): FileRecipe | null => {
  const name = nameOf(fields.name);
  const servings = amount(fields.servings);
  const cooked = amount(fields.cookedG);
  if (!name || servings == null || !(servings >= 1) || servings > RECIPE_LIMIT.servings) {
    return null;
  }
  if (cooked != null && cooked !== 0 && !within(cooked, RECIPE_LIMIT.cookedG)) return null;
  if (!lines.length || lines.length > RECIPE_LIMIT.items) return null;
  const items: (FileLine & { grams: number })[] = [];
  for (const raw of lines) {
    const line = isObject(raw) ? toLine(rawOf(raw), linkOf(raw.foodId, known)) : null;
    if (!line || line.grams == null) return null;
    items.push({ ...line, grams: line.grams });
  }
  return {
    row,
    name,
    servings: Math.round(servings),
    cookedG: cooked ? round1(cooked) : null,
    foodId: fields.foodId,
    items,
  };
};

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** An export's child rows of `parentId` (a recipe's items, a saved meal's), in their order. */
const childrenOf = (rows: readonly unknown[], key: string, parentId: unknown): unknown[] => {
  const at = (r: unknown) => (isObject(r) && typeof r.orderIndex === 'number' ? r.orderIndex : 0);
  return rows.filter((r) => isObject(r) && r[key] === parentId).sort((a, b) => at(a) - at(b));
};

/** The foods and recipes file: its foods numbered first, then its recipes, in one count. */
const fromFoodsFile = (doc: Record<string, unknown>): FoodFile => {
  const file = emptyFile();
  const foods = list(doc.foods);
  foods.forEach((item, i) => {
    const food = toFileFood(item, i + 1);
    if (food) file.foods.push(food);
    else file.invalidRows.push(i + 1);
  });
  list(doc.recipes).forEach((item, i) => {
    const row = foods.length + i + 1;
    const recipe = isObject(item)
      ? toRecipe(
          {
            name: item.name,
            servings: item.servings,
            cookedG: item.cooked_g ?? item.cookedG,
            foodId: null,
          },
          list(item.ingredients ?? item.items),
          row,
          new Set(),
        )
      : null;
    if (recipe) file.recipes.push(recipe);
    else file.invalidRows.push(row);
  });
  return file;
};

/** A metri export's food tables. A diary entry keeps its link (`linkOf`). Its water (v9) is
 * numbered after the diary entries, then its recipes and saved meals (v11): the file's place, in
 * one count. The package codes (v10) come only on the file's own foods, each a valid code. A
 * star on a food the file does not hold drops quietly. */
const fromExport = (data: Record<string, unknown>, today: string): FoodFile => {
  const foods = list(data.customFoods).flatMap((f) => toFood(f) ?? []);
  const known = new Set(foods.map((f) => f.id));
  const codes = list(data.foodBarcodes).flatMap((item): FileCode[] => {
    if (!isObject(item) || typeof item.code !== 'string') return [];
    const code = canonicalCode(item.code);
    const foodId = item.customFoodId;
    return code && typeof foodId === 'string' && known.has(foodId) ? [{ code, foodId }] : [];
  });
  const file: FoodFile = { ...emptyFile(), foods, codes };
  list(data.foodLogs).forEach((item, i) => {
    let entry: FoodEntry | null = null;
    if (isObject(item)) {
      entry = toEntry(
        {
          date: item.date,
          meal: item.meal,
          food: item.name,
          grams: item.grams,
          kcal: item.kcal,
          protein_g: item.proteinG,
          carbs_g: item.carbsG,
          fat_g: item.fatG,
          fiber_g: item.fiberG,
        },
        i + 1,
        today,
        linkOf(item.foodId, known),
      );
    }
    if (entry) file.entries.push(entry);
    else file.invalidRows.push(i + 1);
  });
  let row = list(data.foodLogs).length;
  list(data.waterLogs).forEach((item) => {
    row += 1;
    const water = isObject(item)
      ? toWater({ date: item.date, water_ml: item.ml }, row, today)
      : null;
    if (water) file.water.push(water);
    else file.invalidRows.push(row);
  });
  const recipeItems = list(data.recipeItems);
  list(data.recipes).forEach((item) => {
    row += 1;
    const recipe = isObject(item)
      ? toRecipe(
          {
            name: item.name,
            servings: item.servings,
            cookedG: item.cookedG,
            foodId: typeof item.foodId === 'string' && known.has(item.foodId) ? item.foodId : null,
          },
          childrenOf(recipeItems, 'recipeId', item.id),
          row,
          known,
        )
      : null;
    if (recipe) file.recipes.push(recipe);
    else file.invalidRows.push(row);
  });
  const mealItems = list(data.savedMealItems);
  list(data.savedMeals).forEach((item) => {
    row += 1;
    const name = isObject(item) ? nameOf(item.name) : null;
    const lines = isObject(item) ? childrenOf(mealItems, 'savedMealId', item.id) : [];
    const items = lines.flatMap((l) =>
      isObject(l) ? (toLine(rawOf(l), linkOf(l.foodId, known)) ?? []) : [],
    );
    if (name && items.length && items.length === lines.length) {
      file.meals.push({ row, name, items });
    } else file.invalidRows.push(row);
  });
  for (const item of list(data.foodFavorites)) {
    const link = isObject(item) ? linkOf(item.foodId, known) : null;
    if (link && !file.favorites.includes(link)) file.favorites.push(link);
  }
  return file;
};

const fromJson = (text: string, today: string): FoodRead => {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'unreadable' };
  }
  if (Array.isArray(raw)) return { ok: true, file: fromList(raw, today) };
  // The foods and recipes file: no export envelope, a list of foods or of recipes.
  if (
    isObject(raw) &&
    raw.exportVersion === undefined &&
    (Array.isArray(raw.foods) || Array.isArray(raw.recipes))
  ) {
    if (typeof raw.version === 'number' && raw.version > FOODS_FILE_VERSION) {
      return { ok: false, reason: 'version' };
    }
    return { ok: true, file: fromFoodsFile(raw) };
  }
  // The envelope only: the food rows get this module's own, stricter checks.
  const envelope = validateImport(raw, []);
  if (!envelope.ok)
    return { ok: false, reason: envelope.reason === 'version' ? 'version' : 'unreadable' };
  return { ok: true, file: fromExport((raw as { data: Record<string, unknown> }).data, today) };
};

/** A picked file's text as entries, whichever of the four shapes it is. `today` is the
 * device's 'YYYY-MM-DD': a diary has nothing after it. */
export const readFoodFile = (text: string, today: string): FoodRead => {
  const body = text.replace(/^\uFEFF/, '');
  const first = body.trimStart()[0];
  return first === '{' || first === '[' ? fromJson(body, today) : fromCsv(body, today);
};

type Keyed = Pick<FoodEntry, 'date' | 'meal' | 'name' | 'grams' | 'kcal'>;

/** A name as both duplicate tests compare it: folded, its spaces collapsed the way a file's
 * names are read (`nameOf`) — a stored name keeps the inner spaces it was typed with. */
const nameKey = (name: string): string => fold(name).trim().replace(/\s+/g, ' ');

/** The duplicate test: the same day, meal, folded name, grams and kcal, rounded as stored. */
export const entryKey = (e: Keyed): string =>
  [
    e.date,
    e.meal,
    nameKey(e.name),
    e.grams == null ? '' : round1(e.grams),
    Math.round(e.kcal),
  ].join('|');

const foodKey = (f: Omit<FileFood, 'id'>): string =>
  [nameKey(f.name), f.kcal, f.proteinG, f.carbsG, f.fatG, f.fiberG, f.servingG].join('|');

/** The water duplicate test: the same day and amount. */
export const waterKey = (w: Pick<WaterEntry, 'date' | 'ml'>): string =>
  `${w.date}|${Math.round(w.ml)}`;

/** A food line's duplicate test: its folded name, grams and kcal, rounded as stored. */
const lineKey = (l: Pick<FileLine, 'name' | 'grams' | 'kcal'>): string =>
  [nameKey(l.name), l.grams == null ? '' : round1(l.grams), Math.round(l.kcal)].join(':');

/** A recipe's duplicate test: its name, servings, cooked weight and every ingredient in order. */
export const recipeKey = (
  r: Pick<FileRecipe, 'name' | 'servings' | 'cookedG'> & {
    items: readonly Pick<FileLine, 'name' | 'grams' | 'kcal'>[];
  },
): string => [nameKey(r.name), r.servings, r.cookedG ?? '', ...r.items.map(lineKey)].join('|');

/** A saved meal's duplicate test: its name and every food in order. */
export const mealKey = (
  m: Pick<FileSavedMeal, 'name'> & { items: readonly Pick<FileLine, 'name' | 'grams' | 'kcal'>[] },
): string => [nameKey(m.name), ...m.items.map(lineKey)].join('|');

/** What the lifter already holds of the diary's shortcuts, as the plan compares them. */
export type HeldShortcuts = {
  /** Each recipe's `recipeKey` and the food it logs through. */
  recipes: readonly { key: string; foodId: string | null }[];
  /** Each saved meal's `mealKey`. */
  meals: readonly string[];
  /** The foods already starred. */
  favorites: readonly string[];
};

const NOTHING_HELD: HeldShortcuts = { recipes: [], meals: [], favorites: [] };

export type FoodImportPlan = {
  /** What lands, each with the id of the food it links to (if any) as it will be stored. */
  entries: FoodEntry[];
  /** Entries the diary already holds. */
  skipped: number;
  /** The file's own foods to create, with their new ids. */
  foods: FileFood[];
  /** The drinks that land. */
  water: WaterEntry[];
  /** Drinks the diary already holds. */
  waterSkipped: number;
  /** The package codes, each on the id its food will have (new or reused); a code the lifter
   * already finds a food by keeps that food (the writer skips it). */
  codes?: FileCode[];
  /** The recipes to create, each with the id its new food is written under. */
  recipes: (FileRecipe & { foodId: string })[];
  /** The saved meals to create. */
  meals: FileSavedMeal[];
  /** The foods to star. */
  favorites: string[];
};

/** What of `items` is new against `held` (keys, a copy each): COUNTED, never collapsed. */
const counted = <T>(
  items: readonly T[],
  held: readonly string[],
  key: (item: T) => string,
): { fresh: T[]; skipped: number } => {
  const have = new Map<string, number>();
  for (const k of held) have.set(k, (have.get(k) ?? 0) + 1);
  const fresh: T[] = [];
  let skipped = 0;
  for (const item of items) {
    const k = key(item);
    const copies = have.get(k) ?? 0;
    if (copies > 0) {
      have.set(k, copies - 1);
      skipped += 1;
    } else fresh.push(item);
  }
  return { fresh, skipped };
};

/**
 * What an import of `file` writes against what is already there. An entry is skipped while
 * the diary holds as many copies of it as the file does — COUNTED, not collapsed: importing
 * the same file twice adds nothing, and two identical entries in one file (two eggs logged
 * one by one) both land the first time instead of one being lost on the way through an
 * export. The file's own foods are reused when the lifter already has one with the same
 * name and values (and the file's twins collapse), so a re-import never doubles "My foods".
 * Water is counted the same way against what was drunk (`drunk`, `waterKey`s). Recipes and
 * saved meals are reused when the lifter already has one with the same name and foods (`held`),
 * a recipe bringing its food with it; a star already on a food is kept, not doubled.
 */
export const planFoodImport = (
  file: FoodFile,
  logged: readonly string[],
  own: readonly FileFood[],
  newId: () => string,
  drunk: readonly string[] = [],
  held: HeldShortcuts = NOTHING_HELD,
): FoodImportPlan => {
  // A recipe's food is the recipe's to write (from its ingredients): never a plain own food.
  const recipeFoods = new Set(file.recipes.flatMap((r) => r.foodId ?? []));
  const byKey = new Map(own.map((f) => [foodKey(f), f.id]));
  const foodIds = new Map<string, string>();
  const foods: FileFood[] = [];
  for (const f of file.foods) {
    if (recipeFoods.has(f.id)) continue;
    const key = foodKey(f);
    let id = byKey.get(key);
    if (!id) {
      id = newId();
      byKey.set(key, id);
      foods.push({ ...f, id });
    }
    foodIds.set(f.id, id);
  }

  // A recipe the lifter already has (or the file's own twin) is reused, its food with it.
  const recipeFood = new Map(held.recipes.map((r) => [r.key, r.foodId]));
  const fresh: { recipe: FileRecipe; foodId: string }[] = [];
  for (const r of file.recipes) {
    const key = recipeKey(r);
    let foodId = recipeFood.get(key);
    if (foodId === undefined) {
      foodId = newId();
      recipeFood.set(key, foodId);
      fresh.push({ recipe: r, foodId });
    }
    if (r.foodId && foodId) foodIds.set(r.foodId, foodId);
  }

  const link = (id: string | null): string | null => id && (foodIds.get(id) ?? id);
  const mapLine = <L extends FileLine>(l: L): L => ({ ...l, foodId: link(l.foodId) });

  const food = counted(file.entries, logged, entryKey);
  const entries = food.fresh.map(mapLine);
  const water = counted(file.water, drunk, waterKey);
  const codes = (file.codes ?? []).flatMap((c) => {
    const foodId = foodIds.get(c.foodId);
    return foodId ? [{ code: c.code, foodId }] : [];
  });

  const mealKeys = new Set(held.meals);
  const meals: FileSavedMeal[] = [];
  for (const m of file.meals) {
    const key = mealKey(m);
    if (mealKeys.has(key)) continue;
    mealKeys.add(key);
    meals.push({ ...m, items: m.items.map(mapLine) });
  }

  const starred = new Set(held.favorites);
  const favorites: string[] = [];
  for (const id of file.favorites) {
    const to = link(id);
    if (!to || starred.has(to)) continue;
    starred.add(to);
    favorites.push(to);
  }

  return {
    entries,
    skipped: food.skipped,
    foods,
    water: water.fresh,
    waterSkipped: water.skipped,
    codes,
    recipes: fresh.map(({ recipe, foodId }) => ({
      ...recipe,
      foodId,
      items: recipe.items.map(mapLine),
    })),
    meals,
    favorites,
  };
};

/** Whether a read file holds anything at all to show. */
export const fileHasContent = (file: FoodFile): boolean =>
  [file.entries, file.invalidRows, file.foods, file.water, file.recipes, file.meals].some(
    (l) => l.length > 0,
  ) || file.favorites.length > 0;

/** Whether a plan writes anything: a new own food, recipe, saved meal or star is news by itself. */
export const planWrites = (plan: FoodImportPlan): boolean =>
  [plan.entries, plan.foods, plan.water, plan.recipes, plan.meals, plan.favorites].some(
    (l) => l.length > 0,
  );

/** First and last day of a set of entries ('YYYY-MM-DD' sorts as text); null when empty. */
export const dateSpan = (
  entries: readonly Pick<FoodEntry, 'date'>[],
): { from: string; to: string } | null => {
  if (!entries.length) return null;
  const days = entries.map((e) => e.date).sort();
  return { from: days[0], to: days[days.length - 1] };
};

/** "4, 9–12, 17": the unreadable rows as the confirm names them, a run of rows as one span.
 * Past `max` spans the rest is a count, so a broken file never floods the dialog. The spans
 * are split by the style's `listSeparator` ("4; 9–12; 17" where the decimal is a comma), and
 * a row stays as the spreadsheet numbers it, never grouped. */
export const rowSpans = (
  rows: readonly number[],
  style: NumberStyle,
  max = 6,
): { text: string; more: number } => {
  const spans: [number, number][] = [];
  for (const r of [...rows].sort((a, b) => a - b)) {
    const last = spans[spans.length - 1];
    if (last && r === last[1] + 1) last[1] = r;
    else spans.push([r, r]);
  }
  const more = spans.slice(max).reduce((n, [a, b]) => n + b - a + 1, 0);
  const text = spans
    .slice(0, max)
    .map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`))
    .join(listSeparator(style));
  return { text, more };
};
