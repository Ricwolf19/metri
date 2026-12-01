import type { BodyPhase } from '@/db/schema';
import { getDocById, type DocSection } from '@/features/docs';
import type { Locale } from '@/i18n';

/**
 * The guides Home suggests, by the phase the lifter is running (`body_goals`):
 * reading for the work in front of them, not the whole library. With no phase,
 * the starter guides the old quick actions pinned. Ids are the knowledge
 * base's (`guides.test.ts` holds every one to both languages).
 */
export const PHASE_GUIDES: Record<BodyPhase | 'none', readonly string[]> = {
  cut: ['breaking-a-plateau', 'fat-loss-myths', 'adaptive-thermogenesis', 'weight-tracking'],
  bulk: ['progressive-overload', 'volume-frequency', 'diet-quality', 'weight-tracking'],
  maintain: ['diet-quality', 'measuring-progress', 'sleep-quality', 'reading-your-numbers'],
  recomp: [
    'personalizing-your-diet',
    'measuring-progress',
    'training-intensity',
    'reading-your-numbers',
  ],
  none: ['choosing-your-phase', 'welcome', 'macros', 'progressive-overload'],
};

/** How many guides the carousel carries at once. */
const GUIDES_SHOWN = 2;

/**
 * The guides for `phase` on day `day` (a running day count): two at a time,
 * moving one along the list each day, so a week shows every one of them.
 */
export const guidesFor = (phase: BodyPhase | null, day: number): string[] => {
  const list = PHASE_GUIDES[phase ?? 'none'];
  const start = ((day % list.length) + list.length) % list.length;
  return Array.from(
    { length: Math.min(GUIDES_SHOWN, list.length) },
    (_, i) => list[(start + i) % list.length],
  );
};

/** Lines that open something other than prose: a heading, a list, a table, a quote, a fence. */
const NOT_PROSE = /^(#|\||[-*+] |>|```|\d+\. )/;

/** A teaser should say one thing; a first sentence this short gets the next one too. */
const SHORT_SENTENCE = 60;
const MAX_TEASER = 220;

const plain = (markdown: string): string =>
  markdown
    // A soft break is a space (as `DocMarkdown` reads it), and emphasis may span one:
    // the generated guides wrap "**Mechanical\ntension**" across lines.
    .replace(/\s*\n\s*/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(\*|_)(\S.*?)\1/g, '$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The opening of a guide as one or two plain sentences: its first paragraph of
 * prose, markdown dropped (links keep their words), cut at a sentence end — a
 * card's body, never the page.
 */
export const docTeaser = (body: string): string => {
  const paragraph =
    body
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .find((p) => p && !NOT_PROSE.test(p)) ?? '';
  const text = plain(paragraph);
  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [text];
  let teaser = sentences[0].trim();
  if (teaser.length < SHORT_SENTENCE && sentences[1]) teaser = `${teaser} ${sentences[1].trim()}`;
  if (teaser.length <= MAX_TEASER) return teaser;
  const cut = teaser.slice(0, MAX_TEASER);
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`;
};

/** The suggested guides as docs in `locale`; one missing there is left out, never an empty card. */
export const suggestedGuides = (
  phase: BodyPhase | null,
  day: number,
  locale: Locale,
): DocSection[] =>
  guidesFor(phase, day).flatMap((id) => {
    const doc = getDocById(locale, id);
    return doc ? [doc] : [];
  });
