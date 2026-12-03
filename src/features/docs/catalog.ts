import type { LocaleCode } from '@/lib/storage';
import { fold } from '@/lib/text';

import { DOC_CATEGORIES, type DocCategory, type DocSection, type GlossaryTerm } from './types';

/** The knowledge base in reading order: metrifitness.com's sections, then each guide's `order`. */
export const orderDocs = (docs: readonly DocSection[]): DocSection[] =>
  [...docs].sort(
    (a, b) =>
      DOC_CATEGORIES.indexOf(a.category) - DOC_CATEGORIES.indexOf(b.category) || a.order - b.order,
  );

/** Each section with its guides, in order; a section with none is left out. */
export const docsByCategory = (
  docs: readonly DocSection[],
): { category: DocCategory; docs: DocSection[] }[] =>
  DOC_CATEGORIES.map((category) => ({
    category,
    docs: docs.filter((d) => d.category === category),
  })).filter((group) => group.docs.length > 0);

/**
 * The guides before and after one, inside its own section (a guide's
 * "previous / next"): reading on stays on the subject, where the web's runs
 * through the whole list.
 */
export const docNeighbours = (
  docs: readonly DocSection[],
  id: string,
): { prev: DocSection | null; next: DocSection | null } => {
  const doc = docs.find((d) => d.id === id);
  if (!doc) return { prev: null, next: null };
  const section = docs.filter((d) => d.category === doc.category);
  const i = section.indexOf(doc);
  return { prev: section[i - 1] ?? null, next: section[i + 1] ?? null };
};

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
 * The glossary page: metrifitness.com's terms and the app's own (`appGlossaryTerms`)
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
