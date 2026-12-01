import { describe, expect, it } from 'vitest';

import { calcFormat } from '../_shared';
import { lbkgConfig } from '../configs/units';
import { initialCalcValues } from '../prefill';
import { KG_PER_LB, kgToLb, lbToKg } from './units';

describe('lb ↔ kg', () => {
  it('converts with the exact legal factor, to two decimals', () => {
    expect(KG_PER_LB).toBe(0.45359237);
    expect(lbToKg(225)).toBe(102.06);
    expect(lbToKg(45)).toBe(20.41);
    expect(kgToLb(100)).toBe(220.46);
    expect(kgToLb(20)).toBe(44.09);
  });

  it('reads nothing from zero, a negative or a non-number', () => {
    expect(lbToKg(0)).toBe(0);
    expect(kgToLb(-5)).toBe(0);
    expect(lbToKg(Number.NaN)).toBe(0);
  });
});

describe('the converter', () => {
  const fmt = calcFormat('comma-point');
  const base = initialCalcValues(lbkgConfig, null);

  it('opens on 100 lb to kilograms, as on metri.info', () => {
    const result = lbkgConfig.compute(base, fmt);
    expect(result?.primaryValue).toBe('45.36');
    expect(result?.primaryUnit).toBe('kg');
    expect(result?.rows?.[0]).toEqual({ labelKey: 'calc.result.pounds', value: '100 lb' });
  });

  it('goes the other way', () => {
    const result = lbkgConfig.compute({ ...base, value: 100, direction: 'kglb' }, fmt);
    expect(result?.primaryValue).toBe('220.46');
    expect(result?.primaryUnit).toBe('lb');
  });

  it("writes the factor whole, in the lifter's style", () => {
    const result = lbkgConfig.compute(base, calcFormat('point-comma'));
    expect(result?.rows?.[1].value).toBe('1 lb = 0,45359237 kg');
  });

  it('has no result for nothing', () => {
    expect(lbkgConfig.compute({ ...base, value: 0 }, fmt)).toBeNull();
  });
});
