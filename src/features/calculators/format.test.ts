import { describe, expect, it } from 'vitest';

import { interpolate } from '@/i18n/interpolate';
import { en } from '@/i18n/en';

import { calcFormat } from './_shared';
import { whtr } from './configs/body';
import { tdeeConfig } from './configs/energy';
import { plates } from './configs/strength';
import type { CalcUnits } from './measures';
import { initialCalcValues } from './prefill';

const KG: CalcUnits = { body: 'kg', equipment: 'kg' };

describe('calcFormat', () => {
  it("writes a result in the lifter's style: it printed US style even in Spanish", () => {
    const values = initialCalcValues(tdeeConfig, null, KG);
    const point = tdeeConfig.compute(values, calcFormat('comma-point'), KG);
    const comma = tdeeConfig.compute(values, calcFormat('point-comma'), KG);
    expect(point?.primaryValue).toMatch(/^\d,\d{3}$/);
    expect(comma?.primaryValue).toBe(point?.primaryValue.replace(',', '.'));
  });

  it('keeps three decimals at most, or exactly the ones a result reads at', () => {
    expect(calcFormat('point-comma')(1.23456)).toBe('1,235');
    expect(calcFormat('comma-point')(0.5, { decimals: 2 })).toBe('0.50');
    const ratio = whtr.compute(initialCalcValues(whtr, null, KG), calcFormat('space-comma'), KG);
    expect(ratio?.primaryValue).toMatch(/^0,\d{2}$/);
  });

  it("names a rack's ends as numbers, so its label follows the style too", () => {
    const rack = plates.fields.find((f) => f.name === 'rack');
    const kg = rack?.kind === 'select' ? rack.options[0] : undefined;
    expect(kg?.labelVars).toEqual({ max: 25, min: 0.5 });
    expect(interpolate(en['calc.rack.kg'], kg?.labelVars, 'point-comma')).toBe(
      'kg plates (25 down to 0,5)',
    );
  });
});
