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
 * A shipped food. Values come from USDA FoodData Central at build time
 * (`scripts/build-foods.ts`); the bilingual names and the selection are ours.
 * `id` is a slug and is written into `food_logs.foodId` — never rename one.
 */
export type CatalogFood = Per100 & {
  id: string;
  fdcId: number;
  en: string;
  es: string;
  category: FoodCategory;
  servingG: number;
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
};

export const fromCatalog = (f: CatalogFood, locale: LocaleCode): Food => ({
  id: f.id,
  name: locale === 'es' ? f.es : f.en,
  servingG: f.servingG,
  source: 'catalog',
  kcal: f.kcal,
  proteinG: f.proteinG,
  carbsG: f.carbsG,
  fatG: f.fatG,
  fiberG: f.fiberG,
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

/** Where a folded name stands against the query: lower is better (`searchFoods`). */
const matchTier = (name: string, phrase: string, first: string): number => {
  if (name === phrase) return 0;
  if (name.startsWith(phrase)) return 1;
  if (name.startsWith(first)) return 2;
  // A later word that starts with it: "Brown rice" for "rice", before "Licorice".
  return name.split(/[\s,()/-]+/).some((w) => w.startsWith(first)) ? 3 : 4;
};

const mineFirst = (a: Food, b: Food): number =>
  Number(b.source === 'custom') - Number(a.source === 'custom');

/**
 * Every query word must appear in the name, folded (lower-case, accents stripped: "plátano" finds
 * "platano" and the reverse). The name that IS the query comes first, then names starting with
 * it, then names with a word starting with its first word ("Brown rice" for "rice"), then the
 * rest; within a tier the lifter's own foods lead, then shorter names, then A to Z.
 */
export const searchFoods = (foods: readonly Food[], query: string): Food[] => {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const phrase = words.join(' ');
  const first = words[0];
  return foods
    .map((food) => ({ food, name: fold(food.name) }))
    .filter(({ name }) => words.every((w) => name.includes(w)))
    .map((m) => ({ ...m, tier: matchTier(m.name, phrase, first) }))
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        mineFirst(a.food, b.food) ||
        a.name.length - b.name.length ||
        a.name.localeCompare(b.name),
    )
    .map(({ food }) => food);
};

/** Every food A to Z by its folded name, the lifter's own first: the Search tab before a word is typed. */
export const sortFoods = (foods: readonly Food[]): Food[] =>
  foods
    .map((food) => ({ food, name: fold(food.name) }))
    .sort((a, b) => mineFirst(a.food, b.food) || a.name.localeCompare(b.name))
    .map(({ food }) => food);

/** The label for a logged entry: the catalogue's name in the CURRENT language
 * when the food is still known, else the name as it was logged. */
export const entryLabel = (
  entry: { foodId: string | null; name: string },
  catalog: readonly CatalogFood[],
  locale: LocaleCode,
): string => {
  const known = entry.foodId ? catalog.find((f) => f.id === entry.foodId) : undefined;
  return known ? (locale === 'es' ? known.es : known.en) : entry.name;
};
