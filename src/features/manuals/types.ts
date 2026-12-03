import type { TranslationKey } from '@/i18n';

/**
 * A section's manual, in the shape of metrifitness.com's explainers (the ⓘ on its
 * analytics cards: what it shows, how it is worked out, how to read it), cut
 * for a phone's half sheet: every part is a dictionary key, a line or two,
 * and the reading is short bullets. Content lives beside the feature it
 * explains (`<feature>/manuals.ts`); `ManualSheet` draws any of them.
 */
export type Manual = {
  /** The sheet's title: the section's own name, so the "?" and its sheet say the same. */
  title: TranslationKey;
  /** What the section shows. */
  what: TranslationKey;
  /** Where its numbers come from, when that is worth knowing to read them. */
  how?: TranslationKey;
  /** How to read it, a bullet each. */
  read: readonly TranslationKey[];
  /** What to do with it. */
  act: TranslationKey;
  /** The guide that goes deeper (`/docs/<id>`), in both languages. */
  docId?: string;
};
