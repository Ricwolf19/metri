import type { LocaleCode } from '@/lib/storage';
import { fold } from '@/lib/text';

import { DOC_CATEGORIES, type DocSection, type GlossaryTerm } from './types';

/** The knowledge base in reading order: metri.info's sections, then each guide's `order`. */
export const orderDocs = (docs: readonly DocSection[]): DocSection[] =>
  [...docs].sort(
    (a, b) =>
      DOC_CATEGORIES.indexOf(a.category) - DOC_CATEGORIES.indexOf(b.category) || a.order - b.order,
  );

const GLOSSARY_HEAD: Record<LocaleCode, [string, string]> = {
  en: ['Term', 'Meaning'],
  es: ['Término', 'Significado'],
};

/** Code-unit order of the folded term: "% de grasa" and "1RM" first, accents ignored. */
const byTerm = (a: GlossaryTerm, b: GlossaryTerm): number => {
  const [x, y] = [fold(a.term), fold(b.term)];
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * The glossary page: metri.info's terms and the app's own (`appGlossaryTerms`)
 * as one alphabetical table. The web draws its list from data too, so both
 * pages define every web term in the same words.
 */
export const glossaryDoc = (
  meta: Omit<DocSection, 'body'>,
  terms: readonly GlossaryTerm[],
  locale: LocaleCode,
): DocSection => {
  const [term, meaning] = GLOSSARY_HEAD[locale];
  const cell = (text: string) => text.replace(/\|/g, '\\|');
  const rows = [...terms].sort(byTerm).map((t) => `| **${cell(t.term)}** | ${cell(t.meaning)} |`);
  return { ...meta, body: [`| ${term} | ${meaning} |`, '| --- | --- |', ...rows].join('\n') };
};
