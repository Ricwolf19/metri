import { describe, expect, it } from 'vitest';

import { segmentsFit } from './segment-fit';

describe('segmentsFit', () => {
  it('shares the track while the widest label fits its share', () => {
    expect(segmentsFit(60, 3, 300)).toBe(true);
    expect(segmentsFit(100, 3, 300)).toBe(true);
  });

  // The meal ideas' filter: five shares of a phone's track, "Breakfast" wider
  // than its fifth. It used to shrink on its own; now the whole track scrolls.
  it('scrolls once the widest label is wider than its share', () => {
    expect(segmentsFit(76, 5, 346)).toBe(false);
  });

  it('judges by the widest, not the sum: equal shares or none', () => {
    // 120 + 40 + 40 is 200, under 300, but three shares of 120 are not.
    expect(segmentsFit(120, 3, 300)).toBe(false);
  });

  it('stays fitted until both widths are measured', () => {
    expect(segmentsFit(0, 5, 346)).toBe(true);
    expect(segmentsFit(76, 5, 0)).toBe(true);
  });

  it('forgives the layout half a dp of rounding', () => {
    expect(segmentsFit(100.15, 3, 300)).toBe(true);
  });
});
