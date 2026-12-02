import { barInUnit, barsFor } from '@/features/training/plate-math';
import type { TranslationKey } from '@/i18n/en';
import type { Units } from '@/lib/storage';

import {
  type OneRmFormula,
  PLATE_SETS,
  type PlateRack,
  RM_PERCENTAGES,
  type Sex,
  dotsScore,
  oneRm,
  plateLoad,
} from '../math';
import { C, SEX_OPTIONS, num, str } from '../_shared';
import { asShown } from '../measures';
import type { CalcConfig } from '../types';

/** The bars a gym of `unit` holds, heaviest first, as the load sheet's chips read them. */
const barsIn = (unit: Units) =>
  barsFor(unit)
    .filter((bar) => bar.kg > 0)
    .map((bar) => barInUnit(bar, unit));

export const onerm: CalcConfig = {
  id: 'onerm',
  fields: [
    {
      name: 'weight',
      kind: 'number',
      labelKey: 'calc.weight',
      unit: 'kg',
      min: 1,
      max: 500,
      step: 0.5,
      default: 100,
      measure: { of: 'load', imperial: { min: 2, max: 1100, step: 1, default: 225 } },
    },
    { name: 'reps', kind: 'number', labelKey: 'calc.reps', min: 1, max: 20, step: 1, default: 5 },
    {
      name: 'formula',
      kind: 'select',
      labelKey: 'calc.formula',
      default: 'epley',
      options: [
        { value: 'epley', labelKey: 'calc.formula.epley' },
        { value: 'brzycki', labelKey: 'calc.formula.brzycki' },
      ],
    },
  ],
  compute: (v, fmt, { equipment: unit }) => {
    // Epley and Brzycki scale the weight by the reps, so they run on it as lifted:
    // through kg, the maths' tenth wrote 225 lb × 5 as 262.6 lb, not 262.5.
    const w = asShown(num(v, 'weight'), unit);
    const reps = num(v, 'reps');
    const max = oneRm(w, reps, str(v, 'formula') as OneRmFormula);
    if (max <= 0) return null;
    const atPct = (pct: number) => Math.round(((max * pct) / 100) * 10) / 10;
    return {
      primaryLabelKey: 'calc.result.oneRm',
      primaryValue: fmt(max),
      primaryUnit: unit,
      rows: RM_PERCENTAGES.filter((p) => p.pct < 100).map((p) => ({
        label: `${p.pct}% · ${p.reps}`,
        value: `${fmt(atPct(p.pct))} ${unit}`,
      })),
      chart: {
        kind: 'bars',
        max,
        bars: RM_PERCENTAGES.map((p) => ({
          label: `${p.pct}%`,
          value: (max * p.pct) / 100,
          display: `${fmt(atPct(p.pct))} ${unit}`,
          color: C.green,
          highlight: p.pct === 100,
        })),
      },
    };
  },
};

export const plates: CalcConfig = {
  id: 'plates',
  fields: [
    {
      name: 'target',
      kind: 'number',
      labelKey: 'calc.targetWeight',
      unit: 'kg',
      min: 20,
      max: 500,
      step: 2.5,
      default: 100,
      // The loads people walk up to most, lightest first.
      presets: [60, 80, 100, 120, 140, 160, 180, 200],
      // A pound rack moves by a pair of 2.5s; its milestones are 45s and 25s a side
      // (135 is one 45, 405 is four).
      measure: {
        of: 'load',
        imperial: {
          min: 45,
          max: 1100,
          step: 5,
          default: 225,
          presets: [95, 135, 185, 225, 275, 315, 365, 405],
        },
      },
    },
    {
      name: 'bar',
      kind: 'number',
      labelKey: 'calc.barWeight',
      unit: 'kg',
      min: 5,
      max: 25,
      step: 5,
      default: 20,
      // Olympic bar, women's bar, technique bar: the load sheet's bars (`plate-math`).
      presets: barsIn('kg'),
      measure: {
        of: 'load',
        imperial: { min: 10, max: 55, step: 5, default: barsIn('lb')[0], presets: barsIn('lb') },
      },
    },
    {
      name: 'rack',
      kind: 'select',
      labelKey: 'calc.rack',
      default: 'kg',
      gymUnit: true,
      // The rack's ends go in as numbers, so the label writes them in the lifter's style.
      options: (['kg', 'lb'] as const).map((rack) => ({
        value: rack,
        labelKey: `calc.rack.${rack}` as const,
        labelVars: { max: PLATE_SETS[rack][0], min: PLATE_SETS[rack][PLATE_SETS[rack].length - 1] },
      })),
    },
  ],
  compute: (v, fmt) => {
    // Values are held in kg; an lb rack is loaded in lb, so convert once
    // and plate in that unit (a 45 lb plate is not 20.41 kg on the rack).
    const rack: PlateRack = str(v, 'rack') === 'lb' ? 'lb' : 'kg';
    const r = plateLoad(
      asShown(num(v, 'target'), rack),
      asShown(num(v, 'bar'), rack),
      PLATE_SETS[rack],
    );
    if (r.perSide <= 0) return null;
    const rows: { label?: string; labelKey?: TranslationKey; value: string }[] = r.plates.map(
      (p) => ({ label: `${fmt(p.plate)} ${rack}`, value: `× ${p.count}` }),
    );
    if (r.remainder > 0)
      rows.push({ labelKey: 'calc.result.remainder', value: `${fmt(r.remainder)} ${rack}` });
    return {
      primaryLabelKey: 'calc.result.perSide',
      primaryValue: fmt(r.perSide),
      primaryUnit: rack,
      rows,
      chart: { kind: 'barbell', plates: r.plates, unit: rack },
    };
  },
};

export const wilks: CalcConfig = {
  id: 'wilks',
  fields: [
    { name: 'sex', kind: 'select', labelKey: 'calc.sex', default: 'male', options: SEX_OPTIONS },
    {
      name: 'bodyweight',
      kind: 'number',
      // The lifter's own weight, named as such: beside "Lift total", which may be in
      // another unit, a bare "Weight" read as the bar's.
      labelKey: 'calc.bodyWeight',
      unit: 'kg',
      min: 30,
      max: 250,
      step: 0.5,
      default: 90,
      measure: { of: 'bodyWeight', imperial: { min: 66, max: 550, step: 1, default: 200 } },
    },
    {
      name: 'total',
      kind: 'number',
      labelKey: 'calc.liftTotal',
      unit: 'kg',
      min: 50,
      max: 1500,
      step: 2.5,
      default: 500,
      measure: { of: 'load', imperial: { min: 110, max: 3300, step: 5, default: 1100 } },
    },
  ],
  // Each number in the unit it is weighed in: the total on the bar (the gym's unit),
  // the lifter on the scale (the app's). The score has no unit; DOTS reads kg.
  compute: (v, fmt, { body, equipment }) => {
    const score = dotsScore(str(v, 'sex') as Sex, num(v, 'bodyweight'), num(v, 'total'));
    if (score <= 0) return null;
    const total = asShown(num(v, 'total'), equipment);
    const bodyweight = asShown(num(v, 'bodyweight'), body);
    return {
      primaryLabelKey: 'calc.result.dots',
      primaryValue: fmt(score),
      rows: [
        { labelKey: 'calc.liftTotal', value: `${fmt(total)} ${equipment}` },
        { labelKey: 'calc.bodyWeight', value: `${fmt(bodyweight)} ${body}` },
      ],
    };
  },
};
