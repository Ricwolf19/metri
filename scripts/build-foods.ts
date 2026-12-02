/**
 * Builds the food catalogue from USDA FoodData Central (public domain, CC0; see
 * src/features/nutrition/ATTRIBUTION.md):
 *
 *   bun scripts/build-foods.ts                      # downloads both datasets into a cache first
 *   bun scripts/build-foods.ts --fndds <surveyDownload.json> --sr <sr_legacy.json>
 *
 * Writes two GENERATED modules, then formats them:
 * - `src/features/nutrition/foods.data.ts`: the curated staples (`scripts/foods/curated.ts`, SR
 *   Legacy, April 2018) — the foods the meal ideas, the day plans and the knowledge base use.
 * - `src/features/nutrition/fndds.data.ts`: every food in FNDDS 2021–2023 ("as eaten": dishes,
 *   drinks, Mexican and US food) that ships (`shipsFndds`), with metri's Spanish names
 *   (`scripts/foods/es-names.json`, written with `scripts/foods/glossary.ts`). Read lazily by
 *   `catalog.ts`: the app never loads it before the food search needs it.
 *
 * Each food carries kcal, protein, carbs, fat and fiber, the label's sugars, saturated fat and
 * sodium where USDA lists them, its default serving and its household portions — per 100 g. The
 * build fails on a food without a Spanish name or with a name the glossary refuses, so a new FNDDS
 * release lists exactly which names to write. The app itself never fetches anything.
 */
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { unzipSync } from 'fflate';
import prettier from 'prettier';

import {
  FOOD_CATEGORIES,
  type CatalogFood,
  type FoodCategory,
} from '../src/features/nutrition/foods';
import { CURATED_FOODS } from './foods/curated';
import {
  avoidedWords,
  categoryOf,
  DEFAULT_PORTION,
  englishNames,
  type FdcNutrient,
  fnddsId,
  nutrientsOf,
  pickPortions,
  type RawPortion,
  shipsFndds,
  srPortionText,
  twinOf,
} from './foods/transform';

type SrPortion = { amount?: number; modifier?: string; gramWeight?: number };
type SrFood = {
  fdcId: number;
  description: string;
  foodNutrients: FdcNutrient[];
  foodPortions?: SrPortion[];
};
type FnddsPortion = { portionDescription: string; gramWeight?: number };
type FnddsFood = {
  fdcId: number;
  foodCode: string;
  description: string;
  foodNutrients: FdcNutrient[];
  foodPortions?: FnddsPortion[];
  wweiaFoodCategory?: { wweiaFoodCategoryDescription?: string };
};

const DATASETS = {
  fndds: {
    url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_json_2024-10-31.zip',
    key: 'SurveyFoods',
  },
  sr: {
    url: 'https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip',
    key: 'SRLegacyFoods',
  },
} as const;

const fail = (message: string): never => {
  console.error(`✖ ${message}`);
  process.exit(1);
};

const arg = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1] : undefined;
};

/** The dataset's foods: from the path given, else downloaded once into a cache and unzipped. */
const load = async <T>(name: keyof typeof DATASETS): Promise<T[]> => {
  const { url, key } = DATASETS[name];
  let path = arg(name);
  if (!path) {
    const dir = join(tmpdir(), 'metri-foods');
    mkdirSync(dir, { recursive: true });
    path = join(dir, `${name}.json`);
    if (!(await Bun.file(path).exists())) {
      console.log(`↓ ${url}`);
      const res = await fetch(url);
      if (!res.ok) fail(`download failed (${res.status}): ${url}`);
      const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
      const json = Object.entries(files).find(([file]) => file.endsWith('.json'));
      if (!json) fail(`no JSON inside ${url}`);
      await Bun.write(path, json![1]);
    }
  }
  const data = (await Bun.file(path).json()) as Record<string, T[]>;
  return data[key] ?? fail(`${path} has no ${key}`);
};

const [srFoods, fnddsFoods] = [await load<SrFood>('sr'), await load<FnddsFood>('fndds')];

// The curated staples, from SR Legacy, as before: the same ids, names and serving. Their
// household portions are settled once the FNDDS foods that repeat them have added theirs.
const stapleRaw = new Map<string, RawPortion[]>();
const staples: CatalogFood[] = CURATED_FOODS.map((c) => {
  const hits = srFoods.filter((f) => {
    const d = f.description.toLowerCase();
    return c.match.every((t) => d.includes(t)) && !c.exclude.some((t) => d.includes(t));
  });
  if (hits.length !== 1) {
    for (const h of hits.slice(0, 5)) console.error(`    ${h.description}`);
    fail(`${c.id}: expected exactly 1 USDA match, got ${hits.length}`);
  }
  if (!FOOD_CATEGORIES.includes(c.category as FoodCategory)) {
    fail(`${c.id}: unknown category "${c.category}"`);
  }
  const avoided = avoidedWords(c.es);
  if (avoided.length) fail(`${c.id} "${c.es}": ${avoided.join(', ')}`);
  const [food] = hits;
  const n = nutrientsOf(food.foodNutrients);
  const portions = food.foodPortions ?? [];
  stapleRaw.set(
    c.id,
    portions.flatMap((p) => {
      const text = srPortionText(p.amount ?? 1, p.modifier ?? '');
      return text ? [{ text, grams: p.gramWeight ?? 0 }] : [];
    }),
  );
  return {
    id: c.id,
    fdcId: food.fdcId,
    en: c.en,
    es: c.es,
    category: c.category as FoodCategory,
    kcal: n.kcal ?? 0,
    proteinG: n.proteinG ?? 0,
    carbsG: n.carbsG ?? 0,
    fatG: n.fatG ?? 0,
    fiberG: n.fiberG ?? 0,
    sugarsG: n.sugarsG,
    satFatG: n.satFatG,
    sodiumMg: n.sodiumMg,
    // The first household portion, as a sensible amount to prefill (grams only).
    servingG: Math.round(portions[0]?.gramWeight ?? 100),
    portions: [],
  };
});

// FNDDS: every food that ships, with its Spanish name.
const esNames = (await Bun.file(join(import.meta.dir, 'foods/es-names.json')).json()) as Record<
  string,
  string
>;
const missing: string[] = [];
const refused: string[] = [];
type Row = [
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
const rows: Row[] = [];
const twins: string[] = [];
const shipped = [...fnddsFoods]
  .sort((a, b) => a.foodCode.localeCompare(b.foodCode))
  .map((f) => ({
    f,
    n: nutrientsOf(f.foodNutrients),
    wweia: f.wweiaFoodCategory?.wweiaFoodCategoryDescription ?? '',
  }))
  .filter(({ f, n, wweia }) => shipsFndds({ foodCode: f.foodCode, wweia, nutrients: n }));
const enNames = englishNames(shipped.map(({ f }) => f.description));
for (const [at, { f, n, wweia }] of shipped.entries()) {
  const es = esNames[f.foodCode]?.trim();
  if (!es) {
    missing.push(`${f.foodCode}\t${f.description}`);
    continue;
  }
  const avoided = avoidedWords(es);
  if (avoided.length) refused.push(`${f.foodCode} "${es}": ${avoided.join(', ')}`);
  const all = f.foodPortions ?? [];
  const fallback = all.find((p) => p.portionDescription === DEFAULT_PORTION)?.gramWeight;
  const raw = all
    .filter((p) => p.portionDescription !== DEFAULT_PORTION)
    .map((p) => ({ text: p.portionDescription, grams: p.gramWeight ?? 0 }));
  // The same food as a staple: the staple stays, with these portions too.
  const twin = twinOf(staples, { en: enNames[at], es });
  if (twin) {
    stapleRaw.get(twin.id)!.push(...raw);
    twins.push(`${f.foodCode} ${f.description} → ${twin.id}`);
    continue;
  }
  const portions = pickPortions(raw);
  rows.push([
    Number(f.foodCode),
    f.fdcId,
    enNames[at],
    es,
    categoryOf(wweia),
    n.kcal ?? 0,
    n.proteinG ?? 0,
    n.carbsG ?? 0,
    n.fatG ?? 0,
    n.fiberG ?? 0,
    n.sugarsG,
    n.satFatG,
    n.sodiumMg,
    Math.round(fallback ?? portions[0]?.grams ?? 100),
    portions.map((p) => [p.grams, p.text]),
  ]);
}
if (missing.length) {
  await Bun.write(join(tmpdir(), 'metri-foods', 'missing-es.tsv'), missing.join('\n') + '\n');
  fail(
    `${missing.length} FNDDS foods have no Spanish name in scripts/foods/es-names.json — listed in ${join(tmpdir(), 'metri-foods', 'missing-es.tsv')}`,
  );
}
if (refused.length) fail(`Spanish names the glossary refuses:\n${refused.join('\n')}`);
for (const s of staples) s.portions = pickPortions(stapleRaw.get(s.id)!);
const ids = new Set(staples.map((f) => f.id));
for (const r of rows) {
  const id = fnddsId(r[0]);
  if (ids.has(id)) fail(`duplicate id ${id}`);
  ids.add(id);
}

const format = async (path: string, source: string) =>
  prettier.format(source, { ...(await prettier.resolveConfig(path)), filepath: path });

const STAPLES_PATH = 'src/features/nutrition/foods.data.ts';
await Bun.write(
  STAPLES_PATH,
  await format(
    STAPLES_PATH,
    `// GENERATED by scripts/build-foods.ts — do not edit by hand.
// Nutrient values and portions: USDA FoodData Central, SR Legacy (April 2018), public domain.
// Names and the selection: scripts/foods/curated.ts. Values are per 100 g.
import type { CatalogFood } from './foods';

/** The curated staples: what the meal ideas, the day plans and the knowledge base's food pages use. */
export const FOODS: CatalogFood[] = ${JSON.stringify(staples)};
`,
  ),
);

// The bulk stays one food per line and unformatted (`.prettierignore`): a 5,000-line literal
// Prettier would spread over 150,000 lines. A function, so nothing is built until it is called.
const BULK_PATH = 'src/features/nutrition/fndds.data.ts';
await Bun.write(
  BULK_PATH,
  `// GENERATED by scripts/build-foods.ts — do not edit by hand.
// Nutrient values and portions: USDA FoodData Central, FNDDS 2021–2023 (October 2024), public
// domain. Spanish names: metri's translations (scripts/foods/es-names.json). Per 100 g.
// [code, fdcId, en, es, category, kcal, protein, carbs, fat, fiber, sugars, satFat, sodiumMg,
//  servingG, [[grams, portion]…]] — read by catalog.ts.
import type { FnddsRow } from './catalog';

export const fnddsRows = (): FnddsRow[] => [
${rows.map((r) => JSON.stringify(r)).join(',\n')},
];
`,
);

const kb = (path: string) => `${Math.round(Bun.file(path).size / 1024)} KB`;
const portionCount = rows.reduce((s, r) => s + r[14].length, 0);
console.log(`✔ ${staples.length} staples → ${STAPLES_PATH} (${kb(STAPLES_PATH)})`);
console.log(`  ${twins.length} FNDDS foods repeat a staple: kept as the staple, portions merged`);
console.log(
  `✔ ${rows.length} FNDDS foods, ${portionCount} portions → ${BULK_PATH} (${kb(BULK_PATH)})`,
);
