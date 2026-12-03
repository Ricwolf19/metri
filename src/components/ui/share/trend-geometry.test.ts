import { describe, expect, it } from 'vitest';

import { normalizeSeries, trendGeometry } from './trend-geometry';

describe('trendGeometry', () => {
  it('spreads the points across the plot, the highest at the top', () => {
    const g = trendGeometry([0, 1], 100, 50, 5);
    expect(g.dots).toEqual([
      { x: 5, y: 45 },
      { x: 95, y: 5 },
    ]);
    expect(g.lines).toEqual(['M5 45 L95 5']);
    expect(g.areas).toEqual(['M5 45 L95 5 L95 50 L5 50 Z']);
  });

  it('breaks the line at a gap: an unknown week is never drawn across', () => {
    const g = trendGeometry([0, 0.5, null, 1, 0.5], 100, 50, 0);
    expect(g.lines).toHaveLength(2);
    expect(g.dots).toHaveLength(4);
  });

  it('draws a lone point as a dot in the middle, with no line', () => {
    const g = trendGeometry([0.5], 100, 50, 5);
    expect(g.lines).toEqual([]);
    expect(g.areas).toEqual([]);
    expect(g.dots).toEqual([{ x: 50, y: 25 }]);
  });
});

describe('normalizeSeries', () => {
  it('reads values between their own lowest and highest, a tenth kept clear at either end', () => {
    const [lo, mid, hi] = normalizeSeries([80, 81, 82]) as number[];
    expect(lo).toBeCloseTo(1 / 12);
    expect(mid).toBeCloseTo(0.5);
    expect(hi).toBeCloseTo(11 / 12);
  });

  it('keeps the gaps, and lays a flat series along the middle', () => {
    expect(normalizeSeries([80, null, 80])).toEqual([0.5, null, 0.5]);
    expect(normalizeSeries([null, null])).toEqual([null, null]);
  });
});
