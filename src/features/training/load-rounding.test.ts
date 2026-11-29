import { describe, expect, it } from 'vitest';

import { lbToKg } from '@/features/bmr/calc';
import type { Units } from '@/lib/storage';

import { defaultBarKg, kgToUnit, type RowInputMode, type StackDetail } from './load';
import { loadLadder } from './load-rounding';
import { DEFAULT_DUMBBELL_RACK } from './plate-math';

const ladder = (
  mode: RowInputMode,
  unit: Units = 'kg',
  over: Partial<Parameters<typeof loadLadder>[0]> = {},
) =>
  loadLadder({
    mode,
    equipment: null,
    unit,
    rack: DEFAULT_DUMBBELL_RACK[unit],
    stack: null,
    ...over,
  });

/** Back to the display unit, as the row shows it. */
const shown = (kg: number, unit: Units = 'kg') => kgToUnit(kg, unit);

describe('loadLadder', () => {
  it('a bar is its base plus 1.25 kg a side, rounded down within 1 %', () => {
    const bar = ladder({ mode: 'perSide', baseKg: 20, sides: 2 });
    // 42.4 is 0.2 % under 42.5: a whole plate for that is a rounding artefact.
    expect(bar.roundDown(42.4)).toBe(42.5);
    expect(bar.roundDown(41.5)).toBe(40);
    expect(bar.roundDown(91.17)).toBe(90);
    // Below the bar, the bar: the lightest the row can make.
    expect(bar.roundDown(15)).toBe(20);
    expect(bar.lightestKg).toBe(20);
  });

  it('a lb gym is a 45 lb bar and 2.5 lb a side', () => {
    const bar = ladder({ mode: 'perSide', baseKg: defaultBarKg('lb'), sides: 2 }, 'lb');
    expect(shown(bar.roundDown(lbToKg(137)), 'lb')).toBe(135);
    expect(shown(bar.roundDown(lbToKg(139)), 'lb')).toBe(140);
    expect(shown(bar.stepUp(lbToKg(135)), 'lb')).toBe(140);
  });

  it('a single post takes every plate once: 1.25 kg steps on the sled', () => {
    const post = ladder({ mode: 'perSide', baseKg: 0, sides: 1 });
    expect(post.roundDown(21.3)).toBe(21.25);
    expect(post.stepDown(21.25)).toBe(20);
  });

  it("dumbbells are the gym's rack, odd ones included", () => {
    const rack = { start: 5, step: 5, extras: [12] };
    const dumbbells = ladder({ mode: 'perHand' }, 'lb', { equipment: 'dumbbell', rack });
    expect(shown(dumbbells.roundDown(lbToKg(11)), 'lb')).toBe(10);
    expect(shown(dumbbells.roundDown(lbToKg(12.1)), 'lb')).toBe(12);
    expect(shown(dumbbells.stepUp(lbToKg(10)), 'lb')).toBe(12);
    expect(shown(dumbbells.stepDown(lbToKg(15)), 'lb')).toBe(12);
  });

  it('a described stack is its pins, a kg stack in a lb gym staying on them', () => {
    const stack: StackDetail = {
      kind: 'machine',
      baseKg: 0,
      incrementKg: 5,
      steps: 0,
      jumps: [{ fromKg: 50, incrementKg: 10 }],
    };
    const pins = ladder({ mode: 'total' }, 'kg', { equipment: 'machine', stack });
    expect(pins.roundDown(48)).toBe(45);
    expect(pins.roundDown(58)).toBe(50);
    expect(pins.stepUp(50)).toBe(60);
    // The same kg stack read in lb: every answer is a real pin.
    const inLb = ladder({ mode: 'total' }, 'lb', { equipment: 'machine', stack });
    expect(inLb.roundDown(58)).toBeCloseTo(50, 1);
    expect(inLb.stepUp(50)).toBeCloseTo(60, 1);
  });

  it('a stack not described yet, a cable or a plain total goes by 2.5 kg / 5 lb', () => {
    const plain = ladder({ mode: 'total' }, 'kg', { equipment: 'cable' });
    expect(plain.roundDown(36)).toBe(35);
    expect(plain.roundDown(1)).toBe(2.5);
    const lb = ladder({ mode: 'total' }, 'lb');
    expect(shown(lb.roundDown(lbToKg(73)), 'lb')).toBe(70);
  });

  it('a kettlebell goes by 2 kg / 5 lb', () => {
    const bell = ladder({ mode: 'perHand' }, 'kg', { equipment: 'kettlebell' });
    expect(bell.roundDown(17)).toBe(16);
    expect(bell.stepUp(16)).toBe(18);
  });

  it('steps up and down one load, and stays put at the ends', () => {
    const bar = ladder({ mode: 'perSide', baseKg: 20, sides: 2 });
    expect(bar.stepUp(60)).toBe(62.5);
    expect(bar.stepDown(60)).toBe(57.5);
    // Off the ladder: the next real load either way.
    expect(bar.stepUp(61)).toBe(62.5);
    expect(bar.stepDown(61)).toBe(60);
    expect(bar.stepDown(20)).toBe(20);
    const rack = ladder({ mode: 'perHand' }, 'kg', {
      equipment: 'dumbbell',
      rack: { start: 2.5, step: 2.5 },
    });
    expect(rack.stepDown(2.5)).toBe(2.5);
    expect(rack.stepUp(100)).toBe(100);
  });
});
