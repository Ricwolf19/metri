import { foodDocs } from '@/features/nutrition/food-docs';

import { glossaryDoc, orderDocs } from '../catalog';
import type { DocSection } from '../types';

import { appGlossaryTerms, appOnly } from './es/app-only';
import { calculators } from './es/calculators';
import { gettingStarted } from './es/getting-started';
import { glossaryMeta, glossaryTerms } from './es/glossary';
import { nutrition } from './es/nutrition';
import { progress } from './es/progress';
import { recovery } from './es/recovery';
import { supplements } from './es/supplements';
import { training } from './es/training';

/** The Spanish knowledge base, built exactly like `en.ts` (same ids, same order). */
export const es: DocSection[] = orderDocs([
  ...gettingStarted,
  ...calculators,
  ...nutrition,
  ...training,
  ...recovery,
  ...supplements,
  ...progress,
  glossaryDoc(glossaryMeta, [...glossaryTerms, ...appGlossaryTerms], 'es'),
  ...appOnly,
  ...foodDocs('es'),
]);
