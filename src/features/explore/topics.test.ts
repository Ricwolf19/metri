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

  it('names every docs section', () => {
    expect(Object.keys(CATEGORY_LABEL).sort()).toEqual([...DOC_CATEGORIES].sort());
  });
});
