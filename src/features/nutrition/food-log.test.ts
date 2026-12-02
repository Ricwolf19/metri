import { describe, expect, it } from 'vitest';

import type { TFunction } from '@/i18n';
import { en } from '@/i18n/en';
import { es } from '@/i18n/es';
import { interpolate } from '@/i18n/interpolate';
import type { NumberStyle } from '@/lib/number-format';

import { scale } from './diary';
import {
  entryBasis,
  foodTitle,
  gramsFor,
  kilojoules,
  knownFiber,
  portionLabels,
  scaleExtras,
  servingsFor,
  servingText,
  targetShare,
} from './food-log';

const tIn =
  (dict: Record<string, string>, style: NumberStyle): TFunction =>
  (key, vars) =>
    interpolate(dict[key] ?? key, vars, style);

const RICE = { kcal: 365, proteinG: 7.1, carbsG: 80, fatG: 0.7, fiberG: 1.3 };

describe('foodTitle', () => {
  it('puts the variant after the first comma in parentheses', () => {
    expect(foodTitle('White rice, raw')).toEqual({ name: 'White rice', variant: 'raw' });
    expect(foodTitle('Greek yogurt, plain nonfat')).toEqual({
      name: 'Greek yogurt',
      variant: 'plain nonfat',
    });
    expect(foodTitle('Atún, enlatado en agua')).toEqual({
      name: 'Atún',
      variant: 'enlatado en agua',
    });
  });

  it('keeps a name with no variant whole', () => {
    expect(foodTitle('Banana')).toEqual({ name: 'Banana', variant: null });
    expect(foodTitle(', raw')).toEqual({ name: ', raw', variant: null });
    expect(foodTitle('Rice,')).toEqual({ name: 'Rice,', variant: null });
  });
});

describe('servingsFor', () => {
  it("offers the food's serving first, then 100 g", () => {
    expect(servingsFor(158)).toEqual([
      { grams: 158, named: true },
      { grams: 100, named: false },
    ]);
  });

  it('leads with the amount logged last time', () => {
    expect(servingsFor(158, 120)).toEqual([
      { grams: 120, named: false },
      { grams: 158, named: true },
      { grams: 100, named: false },
    ]);
  });

  it('offers each amount once, named as the serving when it is one', () => {
    expect(servingsFor(158, 158)).toEqual([
      { grams: 158, named: true },
      { grams: 100, named: false },
    ]);
    // Last time was 100 g: that stays the default.
    expect(servingsFor(158, 100)).toEqual([
      { grams: 100, named: false },
      { grams: 158, named: true },
    ]);
  });

  it('reads a 100 g serving as plain grams', () => {
    expect(servingsFor(100)).toEqual([{ grams: 100, named: false }]);
  });

  it('skips amounts that are not one', () => {
    expect(servingsFor(0, -5)).toEqual([{ grams: 100, named: false }]);
    expect(servingsFor(50, Number.NaN)).toEqual([
      { grams: 50, named: true },
      { grams: 100, named: false },
    ]);
  });

  it('rounds to a tenth of a gram', () => {
    expect(servingsFor(28.349)[0]).toEqual({ grams: 28.3, named: true });
  });
});

describe('servingsFor with household portions', () => {
  const portions = portionLabels(
    [
      { grams: 15, text: '1 tablespoon' },
      { grams: 30, text: '1 slice' },
      { grams: 170, text: '1 cup' },
      { grams: 250, text: '1 large' },
      { grams: 400, text: '1 large bowl' },
    ],
    'es',
  );

  it('offers the serving, the first portions, then 100 g', () => {
    expect(servingsFor(120, null, portions)).toEqual([
      { grams: 120, named: true },
      { grams: 15, named: true, label: '1 cucharada' },
      { grams: 30, named: true, label: '1 rebanada' },
      { grams: 170, named: true, label: '1 taza' },
      { grams: 250, named: true, label: '1 pieza grande' },
      { grams: 100, named: false },
    ]);
  });

  // FNDDS's default serving often IS a household portion: "1 cup (170 g)" says more than "1 serving".
  it('names an amount by the portion that weighs it', () => {
    expect(servingsFor(170, null, portions)[0]).toEqual({
      grams: 170,
      named: true,
      label: '1 taza',
    });
    expect(servingsFor(120, 30, portions)[0]).toEqual({
      grams: 30,
      named: true,
      label: '1 rebanada',
    });
  });

  it('keeps the old shape without portions', () => {
    expect(servingsFor(158, null, [])).toEqual(servingsFor(158));
  });
});

describe('scaleExtras', () => {
  it('scales what is known and leaves the unknown unknown', () => {
    expect(scaleExtras({ sugarsG: 4.8, satFatG: 1.9, sodiumMg: 38 }, 250)).toEqual({
      sugarsG: 12,
      satFatG: 4.8,
      sodiumMg: 95,
    });
    expect(scaleExtras({ sugarsG: null, satFatG: 0, sodiumMg: null }, 50)).toEqual({
      sugarsG: null,
      satFatG: 0,
      sodiumMg: null,
    });
  });
});

describe('servingText', () => {
  it('names a household portion with its grams', () => {
    expect(servingText({ grams: 240, named: true, label: '1 cup' }, tIn(en, 'comma-point'))).toBe(
      '1 cup (240 g)',
    );
    expect(
      servingText({ grams: 28.3, named: true, label: '1 rebanada' }, tIn(es, 'point-comma')),
    ).toBe('1 rebanada (28,3 g)');
  });

  it('names a serving with its grams, and grams alone otherwise', () => {
    const t = tIn(en, 'comma-point');
    expect(servingText({ grams: 158, named: true }, t)).toBe('1 serving (158 g)');
    expect(servingText({ grams: 37.5, named: false }, t)).toBe('37.5 g');
  });

  it("writes the lifter's decimal separator", () => {
    const t = tIn(es, 'point-comma');
    expect(servingText({ grams: 28.3, named: true }, t)).toBe('1 porción (28,3 g)');
  });
});

describe('targetShare', () => {
  it("is the whole percent of the day's target", () => {
    expect(targetShare(443, 2400)).toBe(18);
    expect(targetShare(0, 2400)).toBe(0);
    expect(targetShare(3000, 2400)).toBe(125);
  });

  it('is nothing at all with no target to measure against', () => {
    expect(targetShare(443, null)).toBeNull();
    expect(targetShare(443, undefined)).toBeNull();
    expect(targetShare(443, 0)).toBeNull();
    expect(targetShare(Number.NaN, 2400)).toBeNull();
  });
});

describe('gramsFor', () => {
  it('counts servings of the food, or grams', () => {
    expect(gramsFor(1.5, 'serving', 158)).toBe(237);
    expect(gramsFor(80, 'g', 158)).toBe(80);
    expect(gramsFor(1 / 3, 'serving', 100)).toBe(33.3);
  });

  it('is null for an amount that is not one', () => {
    expect(gramsFor(null, 'g', 100)).toBeNull();
    expect(gramsFor(0, 'g', 100)).toBeNull();
    expect(gramsFor(-1, 'serving', 100)).toBeNull();
    expect(gramsFor(0.01, 'g', 100)).toBeNull();
  });
});

describe('kilojoules', () => {
  it('converts at 4.184 kJ to the kcal, whole', () => {
    expect(kilojoules(443)).toBe(1854);
    expect(kilojoules(0)).toBe(0);
  });
});

describe('entryBasis', () => {
  const logged = { foodId: 'rice-white-raw', grams: 80, ...scale(RICE, 80) };

  it('rescales from the food while it is known', () => {
    expect(entryBasis(logged, RICE)).toBe(RICE);
  });

  // A deleted own food, or an imported row with no food behind it, still rescales.
  it("divides the entry's own snapshot out when the food is gone", () => {
    const basis = entryBasis({ ...logged, foodId: null }, null);
    expect(basis).not.toBeNull();
    expect(scale(basis!, 80)).toEqual(scale(RICE, 80));
    expect(scale(basis!, 160).kcal).toBe(logged.kcal * 2);
  });

  it('has nothing to scale for a quick add', () => {
    expect(entryBasis({ ...logged, foodId: null, grams: null }, null)).toBeNull();
    expect(entryBasis({ ...logged, foodId: null, grams: 0 }, null)).toBeNull();
  });
});

describe('knownFiber', () => {
  it("never shows a quick add's unasked fiber as a measured zero", () => {
    expect(knownFiber({ foodId: null, fiberG: 0 })).toBeNull();
  });

  it("keeps a food's own zero, and any fiber that was given", () => {
    expect(knownFiber({ foodId: 'egg-whole', fiberG: 0 })).toBe(0);
    expect(knownFiber({ foodId: null, fiberG: 4.2 })).toBe(4.2);
  });
});
