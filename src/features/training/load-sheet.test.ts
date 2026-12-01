import { describe, expect, it } from 'vitest';

import { lbToKg } from '@/features/bmr/calc';

import type { StackDetail } from './load';
import {
  capExactText,
  capTypedText,
  exactCap,
  exactLoad,
  exactMode,
  exactValue,
  loosePlatesOffered,
  machineText,
  platesOfTyped,
  seedLoadSheet,
  sheetMode,
  sheetPins,
  typedFromPlates,
  typedMode,
  untouchedStack,
} from './load-sheet';
import { DEFAULT_DUMBBELL_RACK } from './plate-math';

const base = {
  unit: 'kg' as const,
  rack: DEFAULT_DUMBBELL_RACK.kg,
};

describe('weight sheet seed', () => {
  it('keeps the saved plates while the row still adds up to them', () => {
    const seed = seedLoadSheet({
      ...base,
      equipment: 'barbell',
      initialWeight: '100',
      initialLoad: { kind: 'barbell', barKg: 20, platesKg: [20, 20] },
    });
    expect(seed).toMatchObject({ mode: 'barbell', barId: 'bar-20', plates: [20, 20], sides: 2 });
  });

  it('splits a row that moved off the saved plates over the same bar', () => {
    const seed = seedLoadSheet({
      ...base,
      equipment: 'barbell',
      initialWeight: '60',
      initialLoad: { kind: 'barbell', barKg: 20, platesKg: [20, 20] },
    });
    expect(seed.barId).toBe('bar-20');
    expect(seed.plates.reduce((a, b) => a + b, 0)).toBe(20);
  });

  it('opens a dumbbell on the row as ONE dumbbell, with no hand count to choose', () => {
    const seed = seedLoadSheet({
      ...base,
      equipment: 'dumbbell',
      initialWeight: '22.5',
      initialLoad: { kind: 'dumbbell', perHandKg: 22.5, hands: 1 },
    });
    expect(seed).toMatchObject({ mode: 'dumbbell', perHandText: '22.5' });
    // The count is the exercise's (`defaultHands`), never a field of the sheet.
    expect(seed).not.toHaveProperty('hands');
  });

  it('puts a stack row on its pin, and none when it sits between pins', () => {
    const stack = { kind: 'machine' as const, baseKg: 5, incrementKg: 5, steps: 3 };
    const onPin = seedLoadSheet({
      ...base,
      equipment: 'cable',
      initialWeight: '35',
      initialLoad: stack,
    });
    expect(onPin).toMatchObject({ mode: 'machine', baseText: '5', incText: '5', step: 6 });
    const between = seedLoadSheet({
      ...base,
      equipment: 'cable',
      initialWeight: '37',
      initialLoad: stack,
    });
    expect(between.step).toBeNull();
  });

  it('opens a stack with its plate changes and finds a pin past them', () => {
    const stack = {
      kind: 'machine' as const,
      baseKg: 0,
      incrementKg: 5,
      steps: 0,
      jumps: [{ fromKg: 50, incrementKg: 10 }],
    };
    const seed = seedLoadSheet({
      ...base,
      equipment: 'cable',
      initialWeight: '70',
      initialLoad: stack,
    });
    expect(seed).toMatchObject({ jumps: [{ fromText: '50', stepText: '10' }], step: 12 });
    expect(sheetPins(seed, 'kg').slice(9, 13)).toEqual([45, 50, 60, 70]);
  });

  // A kg stack opened in a lb gym: its fields read 11.02 lb plates, and walking
  // them offered a 121.22 pin the stack does not have and lost the row's pin.
  it('keeps a saved stack exact in the other unit until its fields change', () => {
    const stack = {
      kind: 'machine' as const,
      baseKg: 0,
      incrementKg: 5,
      steps: 0,
      jumps: [{ fromKg: 50, incrementKg: 10 }],
    };
    const seed = seedLoadSheet({
      ...base,
      unit: 'lb',
      equipment: 'cable',
      initialWeight: '132.28',
      initialLoad: stack,
    });
    expect(seed).toMatchObject({ incText: '11.02', step: 11 });
    const kept = untouchedStack(seed, seed, stack);
    expect(kept).toBe(stack);
    expect(sheetPins(seed, 'lb', kept).slice(9, 13)).toEqual([99.21, 110.23, 132.28, 154.32]);
    // Typed fields describe a new stack, walked as typed.
    expect(untouchedStack({ ...seed, incText: '10' }, seed, stack)).toBeNull();
  });

  it('carries the rack into the dumbbell fields', () => {
    const seed = seedLoadSheet({
      ...base,
      equipment: 'dumbbell',
      initialWeight: '',
      initialLoad: null,
    });
    expect(seed).toMatchObject({
      rackStartText: '2.5',
      rackStepText: '2.5',
      rackJumps: [{ fromText: '50', stepText: '5' }],
    });
  });
});

describe('exact weight', () => {
  const plates = { weight: 20, kg: 20, sides: 2 as const };
  const stack: StackDetail = { kind: 'machine', baseKg: 5, incrementKg: 5, steps: 0 };
  const pins = [5, 10, 15, 20, 25, 30];
  const exact = (
    mode: 'barbell' | 'machine' | 'dumbbell',
    value: number,
    unit: 'kg' | 'lb' = 'kg',
  ) => exactLoad({ mode, value, unit, hands: 2, base: plates, stack: { pins, detail: stack } });

  // The owner's call: "in some cases it's better to enter the exact weight".
  it('is offered where the weight is picked, and nowhere it is typed already', () => {
    expect(exactMode('dumbbell', 'dumbbell')).toBe('dumbbell');
    expect(exactMode('machine', 'cable')).toBe('machine');
    expect(exactMode('barbell', 'barbell')).toBe('barbell');
    expect(exactMode('barbell', 'machine')).toBe('barbell');
    // A kettlebell's field takes any number; a plain number is one.
    expect(exactMode('dumbbell', 'kettlebell')).toBeNull();
    expect(exactMode('none', null)).toBeNull();
  });

  it('opens empty: picking stays the fast path', () => {
    const seed = seedLoadSheet({
      ...base,
      equipment: 'dumbbell',
      initialWeight: '13.37',
      initialLoad: null,
    });
    expect(seed.exactText).toBe('');
  });

  it('stops at the cap of what it stands for: one dumbbell, or a total', () => {
    expect(exactCap('dumbbell', 'kg')).toBe(100);
    expect(exactCap('machine', 'kg')).toBe(500);
    expect(exactCap('barbell', 'lb')).toBe(1100);
    expect(capExactText('150', 'dumbbell', 'kg')).toBe('100');
    expect(capExactText('150', 'machine', 'kg')).toBe('150');
    expect(capExactText('2000', 'barbell', 'lb')).toBe('1100');
    // What is not a number past the cap is left as typed.
    expect(capExactText('13,5', 'dumbbell', 'kg')).toBe('13,5');
    expect(capExactText('', 'dumbbell', 'kg')).toBe('');
  });

  it('reads a number above zero, a comma included, and nothing else', () => {
    expect(exactValue('13.37')).toBe(13.37);
    expect(exactValue('13,5')).toBe(13.5);
    expect(exactValue('')).toBeNull();
    expect(exactValue('0')).toBeNull();
    expect(exactValue('abc')).toBeNull();
  });

  it('keeps a dumbbell as one dumbbell counted by the hands, in kg', () => {
    expect(exact('dumbbell', 13.37)).toEqual({ kind: 'dumbbell', perHandKg: 13.37, hands: 2 });
    expect(exact('dumbbell', 27, 'lb')).toEqual({
      kind: 'dumbbell',
      perHandKg: lbToKg(27),
      hands: 2,
    });
  });

  it('keeps a stack total on its pin, and none between pins', () => {
    expect(exact('machine', 20)).toEqual({ ...stack, steps: 3 });
    expect(exact('machine', 22.5)).toBeNull();
    // Not described yet: no pins to land on.
    expect(
      exactLoad({ mode: 'machine', value: 20, unit: 'kg', hands: 2, base: plates, stack: null }),
    ).toBeNull();
  });

  it('keeps plates only when the rack builds the total on the base', () => {
    expect(exact('barbell', 100)).toEqual({ kind: 'barbell', barKg: 20, platesKg: [25, 15] });
    // 101.3 is 40.65 a side: no plates make it.
    expect(exact('barbell', 101.3)).toBeNull();
    // Below the bar there is nothing to load; the bar alone is an empty bar.
    expect(exact('barbell', 15)).toBeNull();
    expect(exact('barbell', 20)).toEqual({ kind: 'barbell', barKg: 20, platesKg: [] });
    // One post takes every plate once.
    expect(
      exactLoad({
        mode: 'barbell',
        value: 70,
        unit: 'kg',
        hands: 2,
        base: { weight: 0, kg: 0, sides: 1 },
        stack: null,
      }),
    ).toEqual({ kind: 'barbell', barKg: 0, platesKg: [25, 25, 20], sides: 1 });
  });
});

describe('a typed number', () => {
  it('is every mode the sheet does not pick', () => {
    expect(typedMode('none', 'bodyweight')).toBe(true);
    expect(typedMode('none', 'band')).toBe(true);
    expect(typedMode('none', 'other')).toBe(true);
    expect(typedMode('dumbbell', 'kettlebell')).toBe(true);
    expect(typedMode('dumbbell', 'dumbbell')).toBe(false);
    expect(typedMode('barbell', 'barbell')).toBe(false);
    expect(typedMode('machine', 'cable')).toBe(false);
  });

  it('adds up plates for a load, never for a band', () => {
    expect(loosePlatesOffered('none', 'bodyweight')).toBe(true);
    expect(loosePlatesOffered('none', null)).toBe(true);
    expect(loosePlatesOffered('none', 'band')).toBe(false);
    expect(loosePlatesOffered('dumbbell', 'kettlebell')).toBe(false);
  });

  it('shows the plates of what is typed, and none when no plates make it', () => {
    expect(platesOfTyped('45', 'kg')).toEqual([25, 20]);
    expect(platesOfTyped('22,5', 'kg')).toEqual([20, 2.5]);
    expect(platesOfTyped('13.37', 'kg')).toEqual([]);
    expect(platesOfTyped('', 'kg')).toEqual([]);
    expect(platesOfTyped('55', 'lb')).toEqual([45, 10]);
  });

  it('writes the plates as their sum, and nothing for none', () => {
    expect(typedFromPlates([20, 2.5, 2.5])).toBe('25');
    expect(typedFromPlates([1.25])).toBe('1.25');
    expect(typedFromPlates([])).toBe('');
  });

  it('stops at its mode’s cap: one bell, or a total', () => {
    expect(capTypedText('150', 'dumbbell', 'kg')).toBe('100');
    expect(capTypedText('600', 'none', 'kg')).toBe('500');
    expect(capTypedText('80', 'none', 'kg')).toBe('80');
    expect(capTypedText('12,', 'none', 'kg')).toBe('12,');
  });

  it('reaches the row as machine text', () => {
    expect(machineText('12,5')).toBe('12.5');
    expect(machineText(' 20 ')).toBe('20');
    expect(machineText('')).toBe('');
    expect(machineText('abc')).toBe('');
  });

  it('opens on the row’s number with the plates that make it', () => {
    const seed = seedLoadSheet({
      ...base,
      equipment: 'bodyweight',
      initialWeight: '22.5',
      initialLoad: null,
    });
    expect(seed.mode).toBe('none');
    expect(seed.plainText).toBe('22.5');
    expect(seed.loosePlates).toEqual([20, 2.5]);
  });
});

describe('sheetMode', () => {
  it('opens on the saved kind, then the caller’s preference, then the first offered', () => {
    expect(sheetMode('other', null, 'none')).toBe('none');
    expect(sheetMode('other', { kind: 'barbell', barKg: 20, platesKg: [] }, 'none')).toBe(
      'barbell',
    );
    expect(sheetMode('other', null)).toBe('barbell');
    // Known equipment locks it, whatever is preferred.
    expect(sheetMode('kettlebell', null, 'none')).toBe('dumbbell');
    expect(sheetMode('machine', null, 'machine')).toBe('machine');
  });
});
