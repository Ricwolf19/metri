import { describe, expect, it } from 'vitest';

import { calcFormat } from './_shared';
import { whtr } from './configs/body';
import { tdeeConfig } from './configs/energy';
import { initialCalcValues } from './prefill';

describe('calcFormat', () => {
  it("writes a result in the lifter's style: it printed US style even in Spanish", () => {
    const values = initialCalcValues(tdeeConfig, null);
    const point = tdeeConfig.compute(values, calcFormat('comma-point'));
    const comma = tdeeConfig.compute(values, calcFormat('point-comma'));
    expect(point?.primaryValue).toMatch(/^\d,\d{3}$/);
    expect(comma?.primaryValue).toBe(point?.primaryValue.replace(',', '.'));
  });

  it('keeps three decimals at most, or exactly the ones a result reads at', () => {
    expect(calcFormat('point-comma')(1.23456)).toBe('1,235');
    expect(calcFormat('comma-point')(0.5, { decimals: 2 })).toBe('0.50');
    const ratio = whtr.compute(initialCalcValues(whtr, null), calcFormat('space-comma'));
    expect(ratio?.primaryValue).toMatch(/^0,\d{2}$/);
  });
});
