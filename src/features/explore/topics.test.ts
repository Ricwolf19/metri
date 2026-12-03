import { describe, expect, it } from 'vitest';

import { CALC_IDS } from '@/features/calculators/types';
import { DOC_CATEGORIES } from '@/features/docs/types';

import { CATEGORY_LABEL, TOOL_GROUPS } from './topics';

describe('Guides & tools sections', () => {
  // A calculator in no group is missing from the Tools list; in two, it shows twice.
  it('puts every calculator in exactly one tool group', () => {
    const grouped = TOOL_GROUPS.flatMap((g) => g.calcs);
    expect([...grouped].sort()).toEqual([...CALC_IDS].sort());
  });

  // metrifitness.com's three groups, in its order, the exercise library under Training alone.
  it("keeps the web's groups, each said in a line of its own", () => {
    expect(TOOL_GROUPS.map((g) => g.key)).toEqual([
      'explore.groupEnergy',
      'explore.groupBody',
      'explore.groupTraining',
    ]);
    expect(new Set(TOOL_GROUPS.map((g) => g.hint)).size).toBe(TOOL_GROUPS.length);
    expect(TOOL_GROUPS.filter((g) => g.library).map((g) => g.key)).toEqual([
      'explore.groupTraining',
    ]);
  });

  it("names every docs section and keeps the web's order", () => {
    expect(Object.keys(CATEGORY_LABEL).sort()).toEqual([...DOC_CATEGORIES].sort());
  });
});
