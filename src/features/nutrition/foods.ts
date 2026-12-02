import type { CustomFood } from '@/db/schema';
import { fold } from '@/lib/text';
import type { LocaleCode } from '@/lib/storage';

/** Shelf the food sits on. Drives grouping and the knowledge-base pages, so a
 * new one needs an i18n key (`food.category.*`) and a docs entry. */
export type FoodCategory =
  'grains' | 'protein' | 'dairy' | 'legumes' | 'fruit' | 'vegetables' | 'fats' | 'other';

export const FOOD_CATEGORIES: FoodCategory[] = [
  'protein',
  'dairy',
  'legumes',
  'grains',
  'vegetables',
  'fruit',
  'fats',
  'other',
];

/** Nutrients per 100 g — the one unit every food in the app is stored in. */
export type Per100 = {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
};

/**
 * What a nutrition label adds to `Per100` when the source has it — sugars, saturated fat (g) and
 * sodium (mg), per 100 g. Null is unknown, never 0: the label leaves the row out.
 */
export type LabelExtras = {
  sugarsG: number | null;
  satFatG: number | null;
  sodiumMg: number | null;
};

/**
 * A household measure: USDA's English description ("1 cup", "1 large") and its weight. The
 * Spanish is written by rule at render (`portionText`), and the build ships only portions it can
 * write.
 */
export type Portion = { grams: number; text: string };

/**
 * A shipped food. Values come from USDA FoodData Central at build time
 * (`scripts/build-foods.ts`); the bilingual names and the selection are ours.
 * `id` is a slug (an FNDDS food's is `fndds-<food code>`) and is written into
 * `food_logs.foodId` — never rename one.
 */
export type CatalogFood = Per100 &
  LabelExtras & {
    id: string;
    fdcId: number;
    en: string;
    es: string;
    category: FoodCategory;
    servingG: number;
    /** Household portions, lightest first; empty when USDA lists none metri can write. */
    portions: readonly Portion[];
  };

/** What the search and the amount sheet work with, whatever its origin. A `packaged` food is a
 * product of the bundled Open Food Facts extract, reached by its barcode (`packaged.ts`). */
export type Food = Per100 & {
  id: string;
  name: string;
  servingG: number;
  source: 'catalog' | 'custom' | 'packaged';
  /** The brand a package prints (a packaged food's); shown above the name. */
  brand?: string | null;
  /** A catalogue food's name in the OTHER language, which the search reads second. */
  alt?: string;
  /** Household portions ("1 cup"), when the source has them. */
  portions?: readonly Portion[];
  /** The label's extras, when the source has them. */
  extras?: LabelExtras;
};

export const fromCatalog = (f: CatalogFood, locale: LocaleCode): Food => ({
  id: f.id,
  name: locale === 'es' ? f.es : f.en,
  alt: locale === 'es' ? f.en : f.es,
  servingG: f.servingG,
  source: 'catalog',
  kcal: f.kcal,
  proteinG: f.proteinG,
  carbsG: f.carbsG,
  fatG: f.fatG,
  fiberG: f.fiberG,
  portions: f.portions,
  extras: { sugarsG: f.sugarsG, satFatG: f.satFatG, sodiumMg: f.sodiumMg },
});

export const fromCustom = (f: CustomFood): Food => ({
  id: f.id,
  name: f.name,
  servingG: f.servingG,
  source: 'custom',
  kcal: f.kcal,
  proteinG: f.proteinG,
  carbsG: f.carbsG,
  fatG: f.fatG,
  fiberG: f.fiberG,
});

type Keys = { name: string; alt: string | null };

/**
 * Each food's folded names, worked out once per food object: the catalogue's are built once per
 * language (`catalog.ts`), so a keystroke over five thousand foods folds nothing but the query.
 */
const KEYS = new WeakMap<Food, Keys>();
const keysOf = (food: Food): Keys => {
  let k = KEYS.get(food);
  if (!k) {
    k = { name: fold(food.name), alt: food.alt ? fold(food.alt) : null };
    KEYS.set(food, k);
  }
  return k;
};

/** Code-point order: on folded names (lower-case, no accents) that is A to Z, and far cheaper
 * than `localeCompare` over the whole catalogue. */
const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * A query word and the forms that also count as it: a Spanish or English plural reads as its
 * singular ("huevos" finds "Huevo", "tamales" "Tamal", "nueces" "Nuez", "eggs" "Egg").
 */
const formsOf = (word: string): string[] => {
  const out = [word];
  if (word.length > 4 && word.endsWith('ces')) out.push(`${word.slice(0, -3)}z`);
  if (word.length > 4 && word.endsWith('es')) out.push(word.slice(0, -2));
  if (word.length > 3 && word.endsWith('s')) out.push(word.slice(0, -1));
  return out;
};

const WORD_SPLIT = /[\s,()/-]+/;

/** Where a folded name stands against the query: lower is better (`searchFoods`). */
const matchTier = (name: string, phrase: string, first: string): number => {
  if (name === phrase) return 0;
  // Starting with the words WHOLE ("Agua tónica" for "agua", "Water, tonic" for "water") comes
  // before starting with a longer word ("Aguacate", "Watermelon"): a word was typed, not the
  // first letters of another.
  if (name.startsWith(phrase)) return /[a-z0-9]/.test(name[phrase.length] ?? '') ? 2 : 1;
  if (name.startsWith(first)) return 3;
  // A later word that starts with it: "Brown rice" for "rice", before "Licorice".
  return name.split(WORD_SPLIT).some((w) => w.startsWith(first)) ? 4 : 5;
};

/** A match through the other language's name ranks after every tier in the app's. */
const ALT_TIER = 6;

const mineFirst = (a: Food, b: Food): number =>
  Number(b.source === 'custom') - Number(a.source === 'custom');

/**
 * Every query word must appear in the name, folded (lower-case, accents stripped: "plátano" finds
 * "platano" and the reverse), a plural reading as its singular too. The name that IS the query
 * comes first, then names starting with it as whole words ("Agua tónica" for "agua"), then names
 * starting with it inside a longer word ("Aguacate"), then names with a word starting with its
 * first word ("Brown rice" for "rice"), then the rest; within a tier the lifter's own foods lead, then
 * shorter names, then A to Z. A catalogue food also answers in the OTHER language (`Food.alt`),
 * after every match in the app's: "egg" finds "Huevo" in Spanish and "huevos" finds "Egg" in
 * English — there each word must start a word of the name, so "pan" does not bring "Spanish rice".
 */
export const searchFoods = (foods: readonly Food[], query: string): Food[] => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const forms = words.map(formsOf);
  // The tier over the query as typed, or as the forms the name holds ("tamal" for "tamales").
  const tierOf = (name: string): number => {
    const held = forms.map((f) => f.find((w) => name.includes(w)) ?? f[0]);
    return Math.min(
      matchTier(name, words.join(' '), words[0]),
      matchTier(name, held.join(' '), held[0]),
    );
  };
  const inName = (name: string) => forms.every((f) => f.some((w) => name.includes(w)));
  const inWords = (name: string) => {
    const parts = name.split(WORD_SPLIT);
    return forms.every((f) => f.some((w) => parts.some((p) => p.startsWith(w))));
  };
  type Hit = { food: Food; name: string; tier: number };
  const hits: Hit[] = [];
  for (const food of foods) {
    const k = keysOf(food);
    if (inName(k.name)) hits.push({ food, name: k.name, tier: tierOf(k.name) });
    else if (k.alt && inWords(k.alt)) {
      hits.push({ food, name: k.alt, tier: ALT_TIER + tierOf(k.alt) });
    }
  }
  return hits
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        mineFirst(a.food, b.food) ||
        a.name.length - b.name.length ||
        byText(a.name, b.name),
    )
    .map(({ food }) => food);
};

/** Every food A to Z by its folded name, the lifter's own first: the Search tab before a word is typed. */
export const sortFoods = (foods: readonly Food[]): Food[] =>
  foods
    .map((food) => ({ food, name: keysOf(food).name }))
    .sort((a, b) => mineFirst(a.food, b.food) || byText(a.name, b.name))
    .map(({ food }) => food);

/** Finds a catalogue food by id: a list to search, or a lookup (`catalog.ts`). */
export type CatalogLookup = readonly CatalogFood[] | ((id: string) => CatalogFood | undefined);

/** The label for a logged entry: the catalogue's name in the CURRENT language
 * when the food is still known, else the name as it was logged. */
export const entryLabel = (
  entry: { foodId: string | null; name: string },
  catalog: CatalogLookup,
  locale: LocaleCode,
): string => {
  const id = entry.foodId;
  const known = !id
    ? undefined
    : typeof catalog === 'function'
      ? catalog(id)
      : catalog.find((f) => f.id === id);
  return known ? (locale === 'es' ? known.es : known.en) : entry.name;
};
