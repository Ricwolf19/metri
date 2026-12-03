import { KG_PER_LB, kgToLb, lbToKg } from '../math';
import { C, num, str } from '../_shared';
import type { CalcConfig } from '../types';

/**
 * The lb ↔ kg converter, metrifitness.com's `lbkg` (its `configs/units.ts`): any amount
 * either way with the exact legal factor. The amount carries no unit of its own
 * — the direction says which it is — so it never follows the app's kg/lb setting.
 */
export const lbkgConfig: CalcConfig = {
  id: 'lbkg',
  fields: [
    {
      name: 'value',
      kind: 'number',
      labelKey: 'calc.value',
      min: 0,
      max: 1000,
      step: 0.5,
      default: 100,
      // Bumper plates, a 45 lb plate and the 135/225/315 lb bar totals.
      presets: [2.5, 10, 20, 45, 100, 135, 225, 315],
    },
    {
      name: 'direction',
      kind: 'select',
      labelKey: 'calc.direction',
      default: 'lbkg',
      options: [
        { value: 'lbkg', labelKey: 'calc.direction.lbkg' },
        { value: 'kglb', labelKey: 'calc.direction.kglb' },
      ],
    },
  ],
  compute: (v, fmt) => {
    const value = num(v, 'value');
    if (value <= 0) return null;
    const toKg = str(v, 'direction') !== 'kglb';
    const lb = toKg ? value : kgToLb(value);
    const kg = toKg ? lbToKg(value) : value;
    return {
      primaryLabelKey: toKg ? 'calc.result.kilograms' : 'calc.result.pounds',
      primaryValue: fmt(toKg ? kg : lb),
      primaryUnit: toKg ? 'kg' : 'lb',
      rows: [
        {
          labelKey: toKg ? 'calc.result.pounds' : 'calc.result.kilograms',
          value: toKg ? `${fmt(lb)} lb` : `${fmt(kg)} kg`,
        },
        // The exact factor, every decimal of it.
        {
          labelKey: 'calc.result.factor',
          value: `1 lb = ${fmt(KG_PER_LB, { maxDecimals: 8 })} kg`,
        },
        { label: '1 kg', value: `${fmt(kgToLb(1))} lb` },
      ],
      chart: {
        kind: 'bars',
        max: Math.max(lb, kg),
        bars: [
          { label: 'lb', value: lb, display: `${fmt(lb)} lb`, color: C.blue, highlight: !toKg },
          { label: 'kg', value: kg, display: `${fmt(kg)} kg`, color: C.lime, highlight: toKg },
        ],
      },
    };
  },
};
