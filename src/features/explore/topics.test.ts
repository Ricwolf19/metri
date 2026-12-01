import { describe, expect, it } from 'vitest';

import { CALC_IDS } from '@/features/calculators/types';
import { DOC_CATEGORIES } from '@/features/docs/types';

import { CATEGORY_LABEL, TOOL_GROUPS, TOPICS } from './topics';

describe('Guides & tools sections', () => {
  // A calculator in no group is missing from the Tools list; in two, it shows twice.
  it('puts every calculator in exactly one tool group', () => {
    const grouped = TOOL_GROUPS.flatMap((g) => g.calcs);
    expect([...grouped].sort()).toEqual([...CALC_IDS].sort());
  });

  it("names every docs section and keeps the web's order", () => {
    expect(Object.keys(CATEGORY_LABEL).sort()).toEqual([...DOC_CATEGORIES].sort());
    expect(TOPICS.flatMap((t) => t.docCategories)).toEqual([...DOC_CATEGORIES]);
  });

  it('gives the picker one section per docs section and per tool group', () => {
    expect(TOPICS).toHaveLength(DOC_CATEGORIES.length + TOOL_GROUPS.length);
    expect(TOPICS.flatMap((t) => t.calcs)).toEqual(TOOL_GROUPS.flatMap((g) => g.calcs));
  });
});
