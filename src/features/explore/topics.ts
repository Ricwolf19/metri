import type { CalcId } from '@/features/calculators/types';
import { DOC_CATEGORIES, type DocCategory } from '@/features/docs/types';
import type { TranslationKey } from '@/i18n/en';

/**
 * Guides & tools follows metri.info's split (owner's call, 2026-12-01: the
 * same names and groups on both, so a reader finds a guide where they found it
 * on the other): the guides in the web's docs sections, the calculators in its
 * three menu groups. Shared by Explore and the quick-actions picker, so both
 * section identically.
 */

/** Each docs section's name, in the web's words ("Getting started", "Recovery"…). */
export const CATEGORY_LABEL: Record<DocCategory, TranslationKey> = {
  'getting-started': 'explore.catGettingStarted',
  calculators: 'explore.catCalculators',
  nutrition: 'explore.catNutrition',
  training: 'explore.catTraining',
  recovery: 'explore.catRecovery',
  supplements: 'explore.catSupplements',
  progress: 'explore.catProgress',
  glossary: 'explore.catGlossary',
};

/**
 * The calculators in metri.info's three groups and order (`CALC_GROUPS` in
 * its `lib/calculators/groups.ts`), less the lb↔kg converter the app lacks.
 * Every calculator sits in exactly one (`topics.test.ts`).
 */
export const TOOL_GROUPS: { key: TranslationKey; calcs: CalcId[] }[] = [
  {
    key: 'explore.groupEnergy',
    calcs: ['tdee', 'macros', 'deficit', 'protein', 'water', 'calsburned'],
  },
  {
    key: 'explore.groupBody',
    calcs: ['bodyfat', 'bmi', 'idealweight', 'ffmi', 'leanmass', 'whtr'],
  },
  {
    key: 'explore.groupTraining',
    calcs: ['onerm', 'plates', 'wilks', 'heartrate'],
  },
];

export type ExploreTopic = {
  key: TranslationKey;
  calcs: CalcId[];
  docCategories: DocCategory[];
};

/** The quick-actions picker's sections: the guides by docs section, then the tools by group. */
export const TOPICS: ExploreTopic[] = [
  ...DOC_CATEGORIES.map((category) => ({
    key: CATEGORY_LABEL[category],
    calcs: [],
    docCategories: [category],
  })),
  ...TOOL_GROUPS.map(({ key, calcs }) => ({ key, calcs, docCategories: [] })),
];
