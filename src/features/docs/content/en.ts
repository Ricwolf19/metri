import { foodDocs } from '@/features/nutrition/food-docs';

import { glossaryDoc, orderDocs } from '../catalog';
import type { DocSection } from '../types';

import { appGlossaryTerms, appOnly } from './en/app-only';
import { calculators } from './en/calculators';
import { gettingStarted } from './en/getting-started';
import { glossaryMeta, glossaryTerms } from './en/glossary';
import { nutrition } from './en/nutrition';
import { progress } from './en/progress';
import { recovery } from './en/recovery';
import { supplements } from './en/supplements';
import { training } from './en/training';

/**
 * The English knowledge base in reading order: metrifitness.com's guides (generated
 * by `scripts/sync-docs.ts`, one module per web section), the app's own
 * (`app-only.ts`) and the food pages (built from the catalogue), each in the
 * web section it belongs to. `es.ts` must yield the same id sequence.
 */
export const en: DocSection[] = orderDocs([
  ...gettingStarted,
  ...calculators,
  ...nutrition,
  ...training,
  ...recovery,
  ...supplements,
  ...progress,
  glossaryDoc(glossaryMeta, [...glossaryTerms, ...appGlossaryTerms], 'en'),
  ...appOnly,
  ...foodDocs('en'),
]);
