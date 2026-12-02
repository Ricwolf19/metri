import { useSyncExternalStore } from 'react';

import type { LocaleCode } from '@/lib/storage';

import { fnddsRows } from './fndds.data';
import { fromCatalog, type CatalogFood, type Food, type FoodCategory } from './foods';
import { FOODS } from './foods.data';

/**
 * The whole food catalogue: the curated staples (`foods.data.ts`, small, always in memory) and
 * the FNDDS foods (`fndds.data.ts`, ~5,000), which are built into objects only the first time
 * something needs them — the food search opening, a lookup of an FNDDS id — and then kept.
 * Nothing on the app's first render touches them: a screen that only names logged entries reads
 * `useCatalogLookup`, which answers from the staples until the rest is loaded by someone else.
 */

/** One FNDDS food as `scripts/build-foods.ts` writes it (one array per food keeps the module small). */
export type FnddsRow = [
  code: number,
  fdcId: number,
  en: string,
  es: string,
  category: FoodCategory,
  kcal: number,
  proteinG: number,
  carbsG: number,
  fatG: number,
  fiberG: number,
  sugarsG: number | null,
  satFatG: number | null,
  sodiumMg: number | null,
  servingG: number,
  portions: [grams: number, text: string][],
];

/** The prefix of an FNDDS food's id; the rest is its USDA food code. */
const FNDDS = 'fndds-';

const fromRow = (r: FnddsRow): CatalogFood => ({
  id: `${FNDDS}${r[0]}`,
  fdcId: r[1],
  en: r[2],
  es: r[3],
  category: r[4],
  kcal: r[5],
  proteinG: r[6],
  carbsG: r[7],
  fatG: r[8],
  fiberG: r[9],
  sugarsG: r[10],
  satFatG: r[11],
  sodiumMg: r[12],
  servingG: r[13],
  portions: r[14].map(([grams, text]) => ({ grams, text })),
});

const STAPLES = new Map(FOODS.map((f) => [f.id, f]));

type Loaded = { all: readonly CatalogFood[]; byId: ReadonlyMap<string, CatalogFood> };
let loaded: Loaded | null = null;
const listeners = new Set<() => void>();

const load = (): Loaded => {
  if (!loaded) {
    const all = [...FOODS, ...fnddsRows().map(fromRow)];
    loaded = { all, byId: new Map(all.map((f) => [f.id, f])) };
    // Told after the caller's render, never during it: the first load happens inside one (the
    // food search's), and a store change mid-render updated another component while rendering.
    queueMicrotask(() => {
      for (const l of listeners) l();
    });
  }
  return loaded;
};

/** Every catalogue food, the staples first. Loads the FNDDS foods on the first call. */
export const catalogFoods = (): readonly CatalogFood[] => load().all;

/** A catalogue food by id; a staple never loads the rest. */
export const catalogFood = (id: string): CatalogFood | undefined =>
  id.startsWith(FNDDS) ? load().byId.get(id) : STAPLES.get(id);

/** Whether an id names a catalogue food (an import keeps such a link). */
export const isCatalogId = (id: string): boolean => catalogFood(id) != null;

/** A catalogue food by id, as far as it is loaded: never pays for the load itself. */
const loadedFood = (id: string): CatalogFood | undefined =>
  loaded ? loaded.byId.get(id) : STAPLES.get(id);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const isLoaded = () => loaded != null;

/**
 * For a screen that NAMES catalogue foods (a logged entry, a day's food) without searching: the
 * staples at once, every food once the catalogue is loaded — and a new lookup then, so the
 * screen re-renders with the names. It never loads anything itself, so the app's first render
 * stays free of five thousand foods; until then an FNDDS entry reads as it was logged.
 */
export const useCatalogLookup = (): ((id: string) => CatalogFood | undefined) => {
  const ready = useSyncExternalStore(subscribe, isLoaded);
  return ready ? catalogFood : loadedFood;
};

const byLocale = new Map<LocaleCode, readonly Food[]>();

/**
 * Every catalogue food as the search lists it, in one language — the same objects every call,
 * so the search's folded names (`searchFoods`) are worked out once per language.
 */
export const catalogFoodsFor = (locale: LocaleCode): readonly Food[] => {
  let foods = byLocale.get(locale);
  if (!foods) {
    foods = catalogFoods().map((f) => fromCatalog(f, locale));
    byLocale.set(locale, foods);
  }
  return foods;
};
