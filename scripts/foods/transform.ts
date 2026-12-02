/**
 * The pure half of `scripts/build-foods.ts`: what becomes of one USDA record. Tested in
 * `transform.test.ts`; the build only reads files, calls these and writes the modules.
 */
import type { FoodCategory } from '../../src/features/nutrition/foods';
import { portionEs } from '../../src/features/nutrition/portions';
import { fold } from '../../src/lib/text';
import { ALLOW, AVOID } from './glossary';

export type FdcNutrient = { nutrient: { id: number }; amount?: number | null };

/** USDA nutrient ids → the per-100 g fields the catalogue keeps. */
const NUTRIENTS = {
  1008: 'kcal',
  1003: 'proteinG',
  1005: 'carbsG',
  1004: 'fatG',
  1079: 'fiberG',
  2000: 'sugarsG',
  1258: 'satFatG',
  1093: 'sodiumMg',
} as const;

type NutrientKey = (typeof NUTRIENTS)[keyof typeof NUTRIENTS];

export type Nutrients = Record<NutrientKey, number | null>;

const round1 = (n: number): number => Math.round(n * 10) / 10;

/**
 * Per 100 g, rounded to a tenth (sodium to the milligram). A nutrient USDA does not list is null,
 * never 0: the label shows a known value or nothing.
 */
export const nutrientsOf = (list: readonly FdcNutrient[]): Nutrients => {
  const out = Object.fromEntries(Object.values(NUTRIENTS).map((k) => [k, null])) as Nutrients;
  for (const n of list) {
    const key = NUTRIENTS[n.nutrient.id as keyof typeof NUTRIENTS];
    if (!key || n.amount == null || !Number.isFinite(n.amount)) continue;
    out[key] = key === 'sodiumMg' ? Math.round(n.amount) : round1(n.amount);
  }
  return out;
};

/** WWEIA categories metri does not ship: infant formula and baby food, and plain water (it has its own log). */
const EXCLUDED_WWEIA =
  /^(Formula, |Baby food|Human milk|Baby juice|Baby water|Tap water|Bottled water)/;

/**
 * Whether an FNDDS food ships: not infant food or water, not one of USDA's recipe parts ("Cheese
 * as ingredient in sandwiches", "Bacon, for use with vegetables": codes 8990… and 9999…), and with
 * an energy value.
 */
export const shipsFndds = (food: {
  foodCode: string;
  wweia: string;
  nutrients: Nutrients;
}): boolean =>
  !EXCLUDED_WWEIA.test(food.wweia) &&
  !/^(8990|9999)/.test(food.foodCode) &&
  food.nutrients.kcal != null;

/** The shelf an FNDDS food sits on, from its WWEIA category; mixed dishes, sweets and drinks are `other`. */
export const categoryOf = (wweia: string): FoodCategory => {
  const w = wweia.toLowerCase();
  if (/^(plant-based (milk|yogurt))/.test(w)) return 'dairy';
  if (/^(milk|flavored milk|cheese|cottage|yogurt|cream and cream|cream cheese)/.test(w))
    return 'dairy';
  if (
    /^(beef|ground beef|pork|lamb|liver|chicken, whole|chicken patties|turkey|fish$|shellfish|eggs|cold cuts|bacon|frankfurters$|sausages)/.test(
      w,
    )
  )
    return 'protein';
  if (/^(beans, peas|soy and meat-alternative|bean, pea, legume dishes)/.test(w)) return 'legumes';
  if (/^(nuts and seeds|butter and animal fats|margarine|salad dressings|mayonnaise)/.test(w))
    return 'fats';
  if (
    /^(rice$|pasta, noodles|yeast breads|rolls and buns|bagels|tortillas$|biscuits|pancakes|ready-to-eat cereal|oatmeal|grits|crackers|saltine)/.test(
      w,
    )
  )
    return 'grains';
  if (
    /^(apples|bananas|grapes|pears|pineapple|strawberries|melons|mango|peaches|citrus fruits|blueberries|other fruits|dried fruits)/.test(
      w,
    )
  )
    return 'fruit';
  if (
    /^(other vegetables|other dark green|white potatoes|mashed potatoes|french fries|other starchy|carrots|other red and orange|string beans|corn$|broccoli|spinach|lettuce|cabbage|onions|tomatoes$|vegetable dishes|fried vegetables|coleslaw|olives)/.test(
      w,
    )
  )
    return 'vegetables';
  return 'other';
};

/** USDA's English, minus "NFS" (not further specified), which tells a lifter nothing. */
export const cleanName = (description: string): string =>
  description
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && s.toUpperCase() !== 'NFS')
    .join(', ');

/** A portion as USDA lists it: its English description and its weight. */
export type RawPortion = { text: string; grams: number };

/** Measures that are weights or volumes, not household portions: grams always cover them. */
const UNIT_ONLY =
  /^[\d\s./]+(oz|fl oz|lb|ml|g|quart)\b(?!.*\b(cup|container|can|bottle|package)\b)/i;

/** Portions a lifter cannot picture, or that name a product: never shipped. */
const UNWANTED = /\b(yields?|yield after cooking|surface inch|cubic inch|guideline|NLEA|school)\b/i;

/** At most this many household portions per food, lightest first. */
export const MAX_PORTIONS = 8;

/**
 * A food's household portions as the catalogue ships them: a real weight, a description that
 * reads in Spanish too (`portionEs`), no weights or volumes in disguise ("1 oz") and nothing
 * USDA only uses for its own sums ("1 oz yields", "1 cubic inch", a school lunch container).
 * One portion per weight — the shortest description, so "1 cup" over "1 individual container"
 * of the same 244 g — and one per description ("1 cup, NFS" reads as "1 cup"); lightest first,
 * at most `MAX_PORTIONS`.
 */
export const pickPortions = (portions: readonly RawPortion[]): RawPortion[] => {
  const byGrams = new Map<number, RawPortion>();
  const texts = new Set<string>();
  const candidates = portions
    .map((p) => ({ text: p.text.replace(/\s+/g, ' ').trim(), grams: round1(p.grams) }))
    .filter((p) => p.grams > 0 && !UNIT_ONLY.test(p.text) && !UNWANTED.test(p.text))
    .flatMap((p) => {
      const es = portionEs(p.text);
      return es ? [{ ...p, key: es.toLowerCase() }] : [];
    })
    .sort((a, b) => a.text.length - b.text.length);
  for (const { key, ...p } of candidates) {
    if (texts.has(key) || byGrams.has(p.grams)) continue;
    texts.add(key);
    byGrams.set(p.grams, p);
  }
  return [...byGrams.values()].sort((a, b) => a.grams - b.grams).slice(0, MAX_PORTIONS);
};

/** FNDDS's own "Quantity not specified": the weight USDA assumes when a person says no amount. */
export const DEFAULT_PORTION = 'Quantity not specified';

const FRACTIONS: Record<string, string> = {
  '0.25': '1/4',
  '0.33': '1/3',
  '0.333': '1/3',
  '0.5': '1/2',
  '0.67': '2/3',
  '0.667': '2/3',
  '0.75': '3/4',
  '1.5': '1 1/2',
  '2.5': '2 1/2',
};

/**
 * SR Legacy writes an amount as a number and a modifier ("0.5", "cup, chopped"). A whole number
 * stays, a kitchen fraction becomes one ("1/2 cup"), anything else is no household portion (null):
 * a description is stored text, so a decimal in it could not follow the lifter's number format
 * (where a point groups thousands, "1.234,5", "1.5 cups" misreads), and a kitchen measure is said
 * as a fraction anyway.
 */
export const srPortionText = (amount: number, modifier: string): string | null => {
  const n = Number.isInteger(amount) ? String(amount) : FRACTIONS[String(amount)];
  return n && modifier.trim() ? `${n} ${modifier.trim()}` : null;
};

/** The words of a Spanish name that the glossary says Mexico does not use; empty when it reads Mexican. */
export const avoidedWords = (name: string): string[] => {
  let folded = fold(name);
  for (const phrase of ALLOW) folded = folded.split(phrase).join(' ');
  const words = new Set(folded.split(/[^a-z0-9]+/));
  return AVOID.filter(([w]) => words.has(w)).map(([w, use]) => `"${w}" (use ${use})`);
};

/**
 * The curated staple an FNDDS food repeats, if any: the same name in either language, folded
 * ("Tortilla de maíz", "Milk, whole" against "Leche entera"). Two foods under one name only
 * confuse the search, so the build keeps the staple (its id is in diaries and meal ideas) and
 * gives it the FNDDS food's household portions.
 */
export const twinOf = <T extends { en: string; es: string }>(
  staples: readonly T[],
  food: { en: string; es: string },
): T | undefined => {
  const en = fold(food.en);
  const es = fold(food.es);
  return staples.find((s) => fold(s.en) === en || fold(s.es) === es);
};

/**
 * Each FNDDS food's English name: USDA's description without "NFS" (`cleanName`), unless that
 * makes two foods read the same ("Popsicle" and "Popsicle, NFS"), when both keep USDA's words.
 */
export const englishNames = (descriptions: readonly string[]): string[] => {
  const clean = descriptions.map(cleanName);
  const count = new Map<string, number>();
  for (const c of clean) count.set(fold(c), (count.get(fold(c)) ?? 0) + 1);
  return clean.map((c, i) => (count.get(fold(c))! > 1 ? descriptions[i] : c));
};

/** An FNDDS food's id in metri: its USDA food code, which survives FNDDS releases (its fdcId does not). */
export const fnddsId = (foodCode: string | number): string => `fndds-${foodCode}`;
