import { parseDecimal } from '@/lib/numbers';

import { scale, type Totals } from './diary';
import { entryBasis } from './food-log';
import type { Per100 } from './foods';
import type { FoodLine } from './saved-meals.repo';

/**
 * A food line being edited — a recipe's ingredient, a saved meal's food — pure: its amount as
 * typed, and what 100 g of it holds so a new amount rescales it (from its own snapshot, the way
 * an entry is rescaled when its food is gone, `entryBasis`). A quick add has no weight: its
 * numbers stay as they were typed.
 */
export type LineDraft = {
  /** The row's React key: stable while lines come and go. */
  key: string;
  foodId: string | null;
  name: string;
  /** The grams as typed; empty for a quick add. */
  grams: string;
  /** 100 g of it; null for a quick add. */
  per100: Per100 | null;
  /** A quick add's own numbers. */
  fixed: Totals | null;
};

/** Past this, an amount is a typo rather than a portion. */
const MAX_LINE_GRAMS = 10_000;

/** Typed grams as a real amount (0.1 g steps), or null. */
export const lineGrams = (raw: string): number | null => {
  const g = parseDecimal(raw);
  return g != null && Number.isFinite(g) && g > 0 && g <= MAX_LINE_GRAMS
    ? Math.round(g * 10) / 10
    : null;
};

/** A stored line, ready to edit. */
export const draftFromLine = (line: FoodLine, key: string): LineDraft => {
  const per100 = entryBasis(line, null);
  return {
    key,
    foodId: line.foodId,
    name: line.name,
    grams: per100 && line.grams != null ? String(line.grams) : '',
    per100,
    fixed: per100
      ? null
      : {
          kcal: line.kcal,
          proteinG: line.proteinG,
          carbsG: line.carbsG,
          fatG: line.fatG,
          fiberG: line.fiberG,
        },
  };
};

/** The line as it would be stored, or null while its amount is not one. */
export const lineFromDraft = (draft: LineDraft): FoodLine | null => {
  if (draft.per100) {
    const grams = lineGrams(draft.grams);
    return grams == null
      ? null
      : { foodId: draft.foodId, name: draft.name, grams, ...scale(draft.per100, grams) };
  }
  return draft.fixed
    ? { foodId: draft.foodId, name: draft.name, grams: null, ...draft.fixed }
    : null;
};

/** Every line as stored, or null when one of them is not ready (or there are none). */
export const linesFromDrafts = (drafts: readonly LineDraft[]): FoodLine[] | null => {
  const lines = drafts.map(lineFromDraft);
  return lines.length && lines.every((l) => l != null) ? (lines as FoodLine[]) : null;
};
