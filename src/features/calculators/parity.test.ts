import { describe, expect, it } from 'vitest';

import { calcFormat } from './_shared';
import { bodyfat, whtr } from './configs/body';
import { macrosConfig, tdeeConfig } from './configs/energy';
import { plates } from './configs/strength';
import type { CalcUnits } from './measures';
import { initialCalcValues } from './prefill';
import type { CalcConfig, CalcValues } from './types';

const fmt = calcFormat('comma-point');
const KG: CalcUnits = { body: 'kg', equipment: 'kg' };
const numberField = (config: CalcConfig, name: string) => {
  const field = config.fields.find((f) => f.name === name);
  if (field?.kind !== 'number') throw new Error(`${config.id} has no number field ${name}`);
  return field;
};

/**
 * The calculators read as metri.info's (`lib/calculators/configs`): the same
 * fields, ranges, quick values, hints and notes.
 */
describe("the calculators against metri.info's", () => {
  // The slider's last stop used to be 60, where the model reads body fat as
  // unknown (`bodyFatPct < 60`): dragging to the end silently put protein back
  // on bodyweight.
  it('keeps the macros body fat slider under the 60 the model reads as unknown', () => {
    const field = numberField(macrosConfig, 'bodyFat');
    expect(field.max).toBe(59.5);
    const values: CalcValues = {
      ...initialCalcValues(macrosConfig, null, KG),
      bodyFat: field.max,
    };
    expect(macrosConfig.compute(values, fmt, KG)?.noteKey).toBe('calc.macrosLeanBasis');
  });

  it('says what the macro split rests on', () => {
    const base = initialCalcValues(macrosConfig, null, KG);
    expect(macrosConfig.compute(base, fmt, KG)?.noteKey).toBeUndefined();
    const lean = macrosConfig.compute({ ...base, bodyFat: 15 }, fmt, KG);
    expect(lean?.noteKey).toBe('calc.macrosLeanBasis');
    expect(lean?.noteVars).toEqual({ perKg: 2.2 });
    // 120 kg on 800 kcal: protein and fat alone pass the calories.
    expect(macrosConfig.compute({ ...base, calories: 800, weight: 120 }, fmt, KG)?.noteKey).toBe(
      'calc.macrosCarbsExhausted',
    );
  });

  it('reads a tape to the millimetre', () => {
    for (const name of ['neck', 'waist', 'hip']) expect(numberField(bodyfat, name).step).toBe(0.1);
    expect(numberField(whtr, 'waist').step).toBe(0.1);
  });

  it('offers the plate calculator its quick values', () => {
    expect(numberField(plates, 'target').presets).toEqual([60, 80, 100, 120, 140, 160, 180, 200]);
    expect(numberField(plates, 'bar').presets).toEqual([20, 15, 10]);
  });

  it('points from the fields to what finds their value', () => {
    expect(numberField(macrosConfig, 'calories').hint?.route?.id).toBe('tdee');
    const bodyFat = numberField(tdeeConfig, 'bodyFat');
    expect(bodyFat.hint?.set).toEqual({
      field: 'formula',
      value: 'katch',
      labelKey: 'calc.hint.useKatch',
    });
  });
});
