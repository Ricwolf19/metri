import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';
import { interpolate } from '@/i18n/interpolate';
import { lbToKg } from '@/features/bmr/calc';
import type { NumberStyle } from '@/lib/number-format';

import type { LoadDetail, RowInputMode } from './load';
import { loadSummary } from './load-summary';

const tIn =
  (dict: Record<string, string>, style: NumberStyle): TFunction =>
  (key, vars) =>
    interpolate(dict[key] ?? key, vars, style);

const BAR: RowInputMode = { mode: 'perSide', baseKg: 20, sides: 2 };

const summary = (over: Partial<Parameters<typeof loadSummary>[0]> = {}) =>
  loadSummary({
    mode: BAR,
    equipment: 'barbell',
    setting: null,
    draft: { weight: '65', load: { kind: 'barbell', barKg: 20, platesKg: [20, 2.5] } },
    hands: 2,
    unilateral: false,
    unit: 'kg',
    style: 'comma-point',
    t: tIn(en, 'comma-point'),
    ...over,
  });

describe('loadSummary', () => {
  // Owner's report (2026-12-01): "BASE 0 KG ⌄ · 180 kg per side · 2×(20 + 2.5)".
  it('names the bar and reads each side’s plates in words, with no arithmetic', () => {
    expect(summary()).toEqual({
      kit: 'Bar · 20 kg',
      action: 'sheet',
      hint: 'Opens the bar and its plates',
      detail: { label: 'Each side', value: '20 + 2.5 kg' },
    });
    expect(
      summary({
        draft: { weight: '100', load: { kind: 'barbell', barKg: 20, platesKg: [20, 20] } },
      }).detail,
    ).toEqual({ label: 'Each side', value: '20 × 2 kg' });
  });

  it('reads the base off the picture the number was built with', () => {
    const light = summary({
      draft: { weight: '45', load: { kind: 'barbell', barKg: 15, platesKg: [15] } },
    });
    expect(light.kit).toBe('Bar · 15 kg');
  });

  it('says an empty bar, an exact weight no plates make, and nothing before a number', () => {
    expect(
      summary({ draft: { weight: '20', load: { kind: 'barbell', barKg: 20, platesKg: [] } } })
        .detail,
    ).toEqual({
      label: 'Each side',
      value: 'no plates',
    });
    expect(summary({ draft: { weight: '101.3', load: null } }).detail).toEqual({
      label: null,
      value: 'Exact weight, no plates make it',
    });
    expect(summary({ draft: { weight: '', load: null } })).toMatchObject({
      kit: 'Bar · 20 kg',
      detail: null,
    });
    expect(
      summary({
        mode: { mode: 'perSide', baseKg: 0, sides: 2 },
        draft: { weight: '40', load: { kind: 'barbell', barKg: 0, platesKg: [20] } },
      }).kit,
    ).toBe('No bar');
  });

  it('names a plate-loaded machine by how it is loaded, and re-asks from it', () => {
    const sled = summary({
      equipment: 'machine',
      mode: { mode: 'perSide', baseKg: 40, sides: 2 },
      draft: { weight: '80', load: { kind: 'barbell', barKg: 40, platesKg: [20] } },
    });
    expect(sled).toMatchObject({
      kit: 'Sled · 40 kg',
      action: 'kind',
      hint: 'Tap to change how this machine is loaded',
      detail: { label: 'Each side', value: '20 kg' },
    });
    const post = summary({
      equipment: 'machine',
      mode: { mode: 'perSide', baseKg: 0, sides: 1 },
      draft: { weight: '25', load: { kind: 'barbell', barKg: 0, platesKg: [20, 5], sides: 1 } },
    });
    expect(post).toMatchObject({
      kit: 'One post',
      detail: { label: 'On the post', value: '20 + 5 kg' },
    });
  });

  it('names a stack, re-asking a machine and opening the sheet on a cable', () => {
    const stack: LoadDetail = { kind: 'machine', baseKg: 5, incrementKg: 5, steps: 3 };
    const total: RowInputMode = { mode: 'total' };
    expect(
      summary({ mode: total, equipment: 'machine', setting: stack, draft: { weight: '20' } }),
    ).toMatchObject({ kit: 'Pin stack', action: 'kind', detail: null });
    expect(
      summary({ mode: total, equipment: 'cable', setting: stack, draft: { weight: '20' } }),
    ).toMatchObject({ kit: 'Pin stack', action: 'sheet', hint: 'Opens the plates and pins' });
  });

  // "Per side" only where the number IS one side's.
  it('names the dumbbells, never doubled, and says per side only for one', () => {
    const hand: RowInputMode = { mode: 'perHand' };
    const pair = summary({ mode: hand, equipment: 'dumbbell', draft: { weight: '22.5' } });
    expect(pair).toEqual({ kit: 'Each dumbbell', action: null, hint: null, detail: null });
    // A split squat's pair loads the working leg with both.
    expect(
      summary({ mode: hand, equipment: 'dumbbell', unilateral: true, draft: { weight: '22.5' } })
        .detail,
    ).toBeNull();
    expect(
      summary({
        mode: hand,
        equipment: 'dumbbell',
        hands: 1,
        unilateral: true,
        draft: { weight: '22.5' },
      }),
    ).toMatchObject({
      kit: 'One dumbbell',
      detail: { label: null, value: '22.5 kg per side' },
    });
    expect(
      summary({ mode: hand, equipment: 'kettlebell', hands: 1, draft: { weight: '16' } }),
    ).toEqual({ kit: null, action: null, hint: null, detail: null });
  });

  it('names a typed number for what it is', () => {
    const total: RowInputMode = { mode: 'total' };
    expect(summary({ mode: total, equipment: 'bodyweight', draft: { weight: '' } }).kit).toBe(
      'Added weight',
    );
    expect(summary({ mode: total, equipment: 'band', draft: { weight: '' } }).kit).toBe(
      'Band weight',
    );
    expect(summary({ mode: total, equipment: 'other', draft: { weight: '50' } })).toEqual({
      kit: null,
      action: null,
      hint: null,
      detail: null,
    });
  });

  it('writes a lb gym’s plates and the lifter’s decimal, in Spanish too', () => {
    const lb = summary({
      unit: 'lb',
      mode: { mode: 'perSide', baseKg: lbToKg(45), sides: 2 },
      draft: {
        weight: '140',
        load: { kind: 'barbell', barKg: lbToKg(45), platesKg: [lbToKg(45), lbToKg(2.5)] },
      },
    });
    expect(lb).toMatchObject({
      kit: 'Bar · 45 lb',
      detail: { label: 'Each side', value: '45 + 2.5 lb' },
    });
    const spanish = summary({ style: 'point-comma', t: tIn(es, 'point-comma') });
    expect(spanish).toMatchObject({
      kit: 'Barra · 20 kg',
      detail: { label: 'Cada lado', value: '20 + 2,5 kg' },
    });
  });
});
