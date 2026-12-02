import type { CustomFood, Meal } from '@/db/schema';
import { validateImport } from '@/features/plan/validate-import';
import { listSeparator, type NumberStyle } from '@/lib/number-format';
import { fold } from '@/lib/text';

import { canonicalCode } from './barcode';
import { columnOf, readCsv, REQUIRED_COLUMNS, WATER_COLUMNS, type FoodCsvColumn } from './food-csv';
import { FOODS } from './foods.data';
import { packagedProductById } from './packaged';
import { MAX_WATER_ML } from './water';

/**
 * A food history file, from its text to what an import would write — pure, so the
 * Nutrition tab (and anything that later helps a lifter fill one) reads every file
 * the same way. Three shapes come in: the CSV (`food-csv.ts`), a plain JSON list of
 * entries with the CSV's keys (what an assistant writes most easily), and a metri
 * export (any version `validateImport` accepts: a full backup or the diary's own
 * file), of which only the food tables are read.
 *
 * Every row is untrusted: a real day not after today, a known meal, a name, and
 * finite numbers under caps no real diary reaches. A row that fails is named by
 * its number, never imported, never fatal to the rest.
 *
 * Water comes in the same files: a row whose `water_ml` holds an amount and that names no
 * food (or names water itself) and no energy is one drink; a row that fills both a food's
 * calories and `water_ml` cannot be read, since it would be one or the other by a guess.
 */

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

export type FoodFile = {
  entries: FoodEntry[];
  /** Rows that hold something but cannot be read, by number. */
  invalidRows: number[];
  foods: FileFood[];
  water: WaterEntry[];
  /** Only a metri export carries them; absent reads as none. */
  codes?: FileCode[];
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

const CATALOG_IDS = new Set(FOODS.map((f) => f.id));

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A real calendar day as 'YYYY-MM-DD', not after `today`; null otherwise. */
const dayOf = (raw: unknown, today: string): string | null => {
  if (typeof raw !== 'string') return null;
  const key = raw.trim();
  const m = DAY.exec(key);
  if (!m) return null;
  const [y, month, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = new Date(Date.UTC(y, month - 1, d));
  const real = day.getUTCFullYear() === y && day.getUTCMonth() === month - 1;
  return real && day.getUTCDate() === d && y >= FIRST_YEAR && key <= today ? key : null;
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

/** One row, checked and stored the way a quick add would store it (kcal whole, the rest
 * to 0.1 g); null when anything present is wrong or a required value is missing. */
const toEntry = (
  raw: RawEntry,
  row: number,
  today: string,
  foodId: string | null,
): FoodEntry | null => {
  const date = dayOf(raw.date, today);
  const meal = typeof raw.meal === 'string' ? MEAL_WORDS.get(fold(raw.meal).trim()) : undefined;
  const name = nameOf(raw.food);
  const kcal = amount(raw.kcal);
  const grams = amount(raw.grams);
  const [proteinG, carbsG, fatG, fiberG] = [raw.protein_g, raw.carbs_g, raw.fat_g, raw.fiber_g]
    .map((v) => amount(v) ?? 0)
    .map(round1);
  if (!date || !meal || !name || !within(kcal, LIMIT.kcal)) return null;
  // Zero grams is no weight given; anything else must be a real amount.
  if (grams != null && grams !== 0 && !within(grams, LIMIT.grams)) return null;
  if (![proteinG, carbsG, fatG, fiberG].every((g) => within(g, LIMIT.macro))) return null;
  return {
    row,
    date,
    meal,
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

const emptyFile = (): FoodFile => ({ entries: [], invalidRows: [], foods: [], water: [] });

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
    const raw: RawEntry = {};
    for (const [key, value] of Object.entries(item)) {
      const column = columnOf(key);
      if (column && !(column in raw)) raw[column] = value;
    }
    addRow(file, raw, i + 1, today);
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

/** A metri export's food tables. A diary entry keeps its link to a catalogue food, a scanned
 * product the extract still lists (`off:<code>`) or one of the file's own foods; a link to
 * anything else (a food deleted before the export) drops. Its water (v9) is numbered after the
 * diary entries: the file's place, in one count. The package codes (v10) come only on the file's
 * own foods, each a valid code. */
const fromExport = (data: Record<string, unknown>, today: string): FoodFile => {
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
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
      const link = item.foodId;
      const foodId =
        typeof link === 'string' &&
        (known.has(link) || CATALOG_IDS.has(link) || packagedProductById(link) != null)
          ? link
          : null;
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
        foodId,
      );
    }
    if (entry) file.entries.push(entry);
    else file.invalidRows.push(i + 1);
  });
  const after = list(data.foodLogs).length;
  list(data.waterLogs).forEach((item, i) => {
    const row = after + i + 1;
    const water = isObject(item)
      ? toWater({ date: item.date, water_ml: item.ml }, row, today)
      : null;
    if (water) file.water.push(water);
    else file.invalidRows.push(row);
  });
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
  // The envelope only: the food rows get this module's own, stricter checks.
  const envelope = validateImport(raw, []);
  if (!envelope.ok)
    return { ok: false, reason: envelope.reason === 'version' ? 'version' : 'unreadable' };
  return { ok: true, file: fromExport((raw as { data: Record<string, unknown> }).data, today) };
};

/** A picked file's text as entries, whichever of the three shapes it is. `today` is the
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
 * Water is counted the same way against what was drunk (`drunk`, `waterKey`s).
 */
export const planFoodImport = (
  file: FoodFile,
  logged: readonly string[],
  own: readonly FileFood[],
  newId: () => string,
  drunk: readonly string[] = [],
): FoodImportPlan => {
  const byKey = new Map(own.map((f) => [foodKey(f), f.id]));
  const foodIds = new Map<string, string>();
  const foods: FileFood[] = [];
  for (const f of file.foods) {
    const key = foodKey(f);
    let id = byKey.get(key);
    if (!id) {
      id = newId();
      byKey.set(key, id);
      foods.push({ ...f, id });
    }
    foodIds.set(f.id, id);
  }

  const food = counted(file.entries, logged, entryKey);
  const entries = food.fresh.map((e) => ({
    ...e,
    foodId: e.foodId && (foodIds.get(e.foodId) ?? e.foodId),
  }));
  const water = counted(file.water, drunk, waterKey);
  const codes = (file.codes ?? []).flatMap((c) => {
    const foodId = foodIds.get(c.foodId);
    return foodId ? [{ code: c.code, foodId }] : [];
  });
  return {
    entries,
    skipped: food.skipped,
    foods,
    water: water.fresh,
    waterSkipped: water.skipped,
    codes,
  };
};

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
