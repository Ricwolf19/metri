/**
 * Open Food Facts products → the rows of `src/features/nutrition/packaged.data.ts`. Pure, so
 * `normalise.test.ts` holds every rule (units, salt → sodium, unknowns, the quality gates) without
 * the network. The download and the file writing are `scripts/build-off-mx.ts`.
 *
 * OFF's `_100g` values are already per 100 g (or per 100 ml for a drink) and in grams; energy
 * comes as kcal and as kJ, sodium as grams of sodium and as grams of salt. Anything a product
 * does not state stays UNKNOWN (null, an empty field in the row), never a made-up 0.
 */
import { canonicalCode } from '../../src/features/nutrition/barcode';

/** One product with the fields the build reads, named as OFF's API and JSONL dump name them
 * (`fromCsvRow` reads the CSV export into the same shape). */
export type OffProduct = {
  code?: unknown;
  product_name?: unknown;
  product_name_es?: unknown;
  generic_name?: unknown;
  generic_name_es?: unknown;
  brands?: unknown;
  quantity?: unknown;
  serving_quantity?: unknown;
  serving_quantity_unit?: unknown;
  nutrition_data_per?: unknown;
  nutriments?: Record<string, unknown> | null;
  last_modified_t?: unknown;
};

/** A product as the app reads it back (`packaged.ts`). `kcal` null: a name to prefill a new
 * food with, nothing to log. */
export type OffRecord = {
  code: string;
  name: string;
  brand: string | null;
  quantity: string | null;
  /** The package's own serving, in g (or ml), when it states one. */
  servingG: number | null;
  /** The label is per 100 ml, not per 100 g. */
  perMl: boolean;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG: number | null;
  sugarsG: number | null;
  satFatG: number | null;
  sodiumMg: number | null;
  /** OFF's last edit, epoch seconds: the newer of two rows for one code wins. */
  modified: number;
};

/** Why a product is left out entirely. */
export type DropReason = 'code' | 'name';

/** Why a product with a name lost its numbers (it stays as a name to prefill). */
export type DowngradeReason = 'energy' | 'macros' | 'mismatch';

export type Verdict =
  | { kind: 'drop'; reason: DropReason }
  | { kind: 'keep'; record: OffRecord; downgraded: DowngradeReason | null };

const KJ_PER_KCAL = 4.184;
/** Milligrams of sodium in a gram of salt (NaCl is 39.3 % sodium; labels use 0.4). */
const SODIUM_MG_PER_SALT_G = 400;
const MAX_KCAL = 900;
const MAX_GRAMS = 100;
/** Pure salt is ~39,300 mg of sodium per 100 g. */
const MAX_SODIUM_MG = 40_000;
const MAX_SERVING = 1000;

export const MAX_NAME = 80;
export const MAX_BRAND = 40;
export const MAX_QUANTITY = 24;

/** A number OFF wrote as a number or as text, or null when it is none or negative. */
const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
};

const within = (v: number | null, max: number): number | null => (v != null && v <= max ? v : null);

/** One line of text, safe inside a row: no separator, no line break, single spaces. */
const clean = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const s = v
    .replace(/[|\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return null;
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return (space > max / 2 ? cut.slice(0, space) : cut).trim();
};

/** A name shouted in capitals ("GALLETAS MARÍAS") reads as a sentence ("Galletas marías"). */
const unshout = (name: string): string => {
  if (name.length < 4 || name !== name.toLocaleUpperCase('es') || !/\p{L}/u.test(name)) {
    return name;
  }
  const lower = name.toLocaleLowerCase('es');
  return lower.charAt(0).toLocaleUpperCase('es') + lower.slice(1);
};

/** Two letters at least: "95" or a string of digits names nothing a shopper would recognise. */
const LETTERS = /\p{L}.*\p{L}/u;

/** The product's name: Spanish first, then its main-language name, then the generic names. */
export const productName = (p: OffProduct): string | null => {
  for (const v of [p.product_name_es, p.product_name, p.generic_name_es, p.generic_name]) {
    const name = clean(v, MAX_NAME);
    if (name && LETTERS.test(name)) return unshout(name);
  }
  return null;
};

/** "S.A. de C.V.", "Inc.", "S de RL": the company behind the brand, not the brand. */
const COMPANY =
  /\b(s\.?\s?a\.?|c\.?\s?v\.?|inc\.?|ltd\.?|llc|s\.?\s?de\s?r\.?\s?l\.?|gmbh)(\s|,|$)/i;

/** The brand a shopper reads on the front: the first of OFF's list that is not a company name. */
export const productBrand = (brands: unknown): string | null => {
  if (typeof brands !== 'string') return null;
  const all = brands
    .split(',')
    .map((b) => clean(b, MAX_BRAND))
    .filter((b): b is string => b != null);
  return all.find((b) => !COMPANY.test(b)) ?? all[0] ?? null;
};

/** kcal per 100: as stated, else converted from kJ (OFF's `energy_100g` is kJ too). */
export const energyKcal = (n: Record<string, unknown>): number | null => {
  const kcal = num(n['energy-kcal_100g']);
  if (kcal != null) return kcal;
  const kj = num(n['energy-kj_100g']) ?? num(n.energy_100g);
  return kj == null ? null : kj / KJ_PER_KCAL;
};

/** Sodium per 100, in mg: as stated (OFF stores grams), else from the salt (× 400 mg per g). */
export const sodiumMg = (n: Record<string, unknown>): number | null => {
  const sodium = num(n.sodium_100g);
  if (sodium != null) return sodium * 1000;
  const salt = num(n.salt_100g);
  return salt == null ? null : salt * SODIUM_MG_PER_SALT_G;
};

/**
 * Whether the stated energy fits the stated macros: 4 kcal a gram of protein and carbohydrate
 * (2.4 for the polyols among them), 9 for fat, 7 for alcohol. A label typed in kJ as kcal, or
 * per serving as per 100 g, misses by far more than the generous tolerance; fiber counted at 2 and
 * rounding stay well inside it.
 */
export const energyFits = (
  kcal: number,
  macros: { proteinG: number; carbsG: number; fatG: number; polyolsG?: number; alcoholG?: number },
): boolean => {
  const polyols = Math.min(macros.polyolsG ?? 0, macros.carbsG);
  const expected =
    4 * macros.proteinG +
    4 * (macros.carbsG - polyols) +
    2.4 * polyols +
    9 * macros.fatG +
    7 * (macros.alcoholG ?? 0);
  return Math.abs(kcal - expected) <= Math.max(60, 0.4 * Math.max(kcal, expected));
};

/** "600 ml", "1 L", "12 fl oz": a package sold by volume, whose label is per 100 ml. */
const VOLUME = /\d\s*(ml|cl|dl|l|lt|litros?|fl\.?\s?oz)\b/i;

/** The CSV export's columns this build reads, by header name. */
const CSV_COLUMNS = [
  'code',
  'product_name',
  'generic_name',
  'brands',
  'quantity',
  'serving_size',
  'serving_quantity',
  'countries_tags',
  'last_modified_t',
  'energy-kcal_100g',
  'energy-kj_100g',
  'energy_100g',
  'proteins_100g',
  'carbohydrates_100g',
  'fat_100g',
  'fiber_100g',
  'sugars_100g',
  'saturated-fat_100g',
  'polyols_100g',
  'alcohol_100g',
  'sodium_100g',
  'salt_100g',
] as const;

type CsvColumn = (typeof CSV_COLUMNS)[number];
export type CsvLayout = Record<CsvColumn, number>;

/** Where each column sits in the export's (tab-separated) header; null when one is missing. */
export const csvColumns = (header: string): CsvLayout | null => {
  const names = header.split('\t');
  const at = {} as CsvLayout;
  for (const column of CSV_COLUMNS) {
    const i = names.indexOf(column);
    if (i < 0) return null;
    at[column] = i;
  }
  return at;
};

/** Sold in Mexico: OFF lists it there, or its code carries GS1 Mexico's prefix (750). */
export const soldInMexico = (countriesTags: string, code: string): boolean =>
  countriesTags.split(',').includes('en:mexico') || /^0?750\d{10}$/.test(code);

/**
 * One line of OFF's CSV export (tab-separated, no quoting) as a product, or null when it is not
 * sold in Mexico. The export names a product in its main language only and states no
 * `nutrition_data_per`: a package sold by volume reads per 100 ml.
 */
export const fromCsvRow = (at: CsvLayout, line: string): OffProduct | null => {
  const f = line.split('\t');
  const cell = (column: CsvColumn): string => f[at[column]] ?? '';
  if (!soldInMexico(cell('countries_tags'), cell('code'))) return null;
  const nutriments: Record<string, unknown> = {};
  for (const column of CSV_COLUMNS) {
    if (column.endsWith('_100g') && cell(column)) nutriments[column] = cell(column);
  }
  const byVolume = VOLUME.test(cell('quantity')) || VOLUME.test(cell('serving_size'));
  return {
    code: cell('code'),
    product_name: cell('product_name'),
    generic_name: cell('generic_name'),
    brands: cell('brands'),
    quantity: cell('quantity'),
    serving_quantity: cell('serving_quantity'),
    nutrition_data_per: byVolume ? '100ml' : '100g',
    nutriments,
    last_modified_t: cell('last_modified_t'),
  };
};

const round1 = (n: number | null): number | null => (n == null ? null : Math.round(n * 10) / 10);
const round0 = (n: number | null): number | null => (n == null ? null : Math.round(n));

/** One OFF product → a row, a name-only row, or nothing (see the module's note). */
export const normaliseProduct = (p: OffProduct): Verdict => {
  const code = typeof p.code === 'string' ? canonicalCode(p.code) : null;
  if (!code) return { kind: 'drop', reason: 'code' };
  const name = productName(p);
  if (!name) return { kind: 'drop', reason: 'name' };

  const n = p.nutriments ?? {};
  const serving = within(num(p.serving_quantity), MAX_SERVING);
  const per = p.nutrition_data_per;
  const base: OffRecord = {
    code,
    name,
    brand: productBrand(p.brands),
    quantity: clean(p.quantity, MAX_QUANTITY),
    servingG: serving && serving > 0 ? round1(serving) : null,
    perMl: per === '100ml' || (per === 'serving' && p.serving_quantity_unit === 'ml'),
    kcal: null,
    proteinG: null,
    carbsG: null,
    fatG: null,
    fiberG: null,
    sugarsG: null,
    satFatG: null,
    sodiumMg: null,
    modified: num(p.last_modified_t) ?? 0,
  };

  const kcal = within(energyKcal(n), MAX_KCAL);
  if (kcal == null) return { kind: 'keep', record: base, downgraded: 'energy' };

  const grams = (key: string): number | null => within(num(n[key]), MAX_GRAMS);
  const proteinG = grams('proteins_100g');
  const carbsG = grams('carbohydrates_100g');
  const fatG = grams('fat_100g');
  const sugars = grams('sugars_100g');
  const satFat = grams('saturated-fat_100g');
  // Nothing weighs more than all of it: a label whose macros pass 100 g per 100 g is a typo.
  if ((proteinG ?? 0) + (carbsG ?? 0) + (fatG ?? 0) > MAX_GRAMS + 5) {
    return { kind: 'keep', record: base, downgraded: 'macros' };
  }
  if (
    proteinG != null &&
    carbsG != null &&
    fatG != null &&
    !energyFits(kcal, {
      proteinG,
      carbsG,
      fatG,
      polyolsG: grams('polyols_100g') ?? undefined,
      alcoholG: grams('alcohol_100g') ?? undefined,
    })
  ) {
    return { kind: 'keep', record: base, downgraded: 'mismatch' };
  }

  return {
    kind: 'keep',
    downgraded: null,
    record: {
      ...base,
      kcal: round0(kcal),
      proteinG: round1(proteinG),
      carbsG: round1(carbsG),
      fatG: round1(fatG),
      fiberG: round1(grams('fiber_100g')),
      // A part never outweighs its whole: sugars over the carbohydrates, saturated over the fat.
      sugarsG: round1(sugars != null && (carbsG == null || sugars <= carbsG + 0.5) ? sugars : null),
      satFatG: round1(satFat != null && (fatG == null || satFat <= fatG + 0.5) ? satFat : null),
      sodiumMg: round0(within(sodiumMg(n), MAX_SODIUM_MG)),
    },
  };
};

/** Two rows for one code: the one with numbers, then the newer edit. */
const better = (a: OffRecord, b: OffRecord): OffRecord => {
  if ((a.kcal == null) !== (b.kcal == null)) return a.kcal == null ? b : a;
  return b.modified > a.modified ? b : a;
};

/** One row per code, sorted by code as text — the order `packaged.ts` searches. */
export const dedupe = (records: Iterable<OffRecord>): OffRecord[] => {
  const byCode = new Map<string, OffRecord>();
  for (const r of records) {
    const held = byCode.get(r.code);
    byCode.set(r.code, held ? better(held, r) : r);
  }
  return [...byCode.values()].sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
};

const field = (v: string | number | null): string => (v == null ? '' : String(v));

/**
 * One row as `packaged.ts` reads it: `code|name|brand|quantity|serving|unit|kcal|protein|carbs|
 * fat|fiber|sugars|saturated fat|sodium mg`, an empty field for an unknown, the trailing empty
 * fields dropped (a name-only row stops after its quantity).
 */
export const encodeRecord = (r: OffRecord): string =>
  [
    r.code,
    r.name,
    field(r.brand),
    field(r.quantity),
    field(r.servingG),
    r.perMl ? 'ml' : '',
    field(r.kcal),
    field(r.proteinG),
    field(r.carbsG),
    field(r.fatG),
    field(r.fiberG),
    field(r.sugarsG),
    field(r.satFatG),
    field(r.sodiumMg),
  ]
    .join('|')
    .replace(/\|+$/, '');
