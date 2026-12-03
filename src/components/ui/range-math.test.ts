import { describe, expect, it } from 'vitest';

import {
  clampTo,
  fractionOf,
  snapToRange,
  stepFrom,
  typedInRange,
  typedValue,
  valueAt,
  type Range,
} from './range-math';

const HEIGHT: Range = { min: 90, max: 250, step: 1 };
const WEIGHT: Range = { min: 25, max: 350, step: 0.5 };
const RATE: Range = { min: 0.1, max: 1.5, step: 0.1 };
// The macros calculator's body fat: its last step stays under the model's 60.
const BODY_FAT: Range = { min: 0, max: 59.5, step: 0.5 };

describe('snapToRange', () => {
  it('snaps to the nearest step counted from the start of the range', () => {
    expect(snapToRange(80.3, WEIGHT)).toBe(80.5);
    expect(snapToRange(80.2, WEIGHT)).toBe(80);
    expect(snapToRange(161.4, HEIGHT)).toBe(161);
  });

  it('writes the step without float noise', () => {
    // 0.1 + 0.2 territory: 0.1 + 6 × 0.1 is 0.7000000000000001 in floats.
    expect(snapToRange(0.68, RATE)).toBe(0.7);
    expect(snapToRange(1.06, RATE)).toBe(1.1);
  });

  it('holds the value inside the range', () => {
    expect(snapToRange(10, WEIGHT)).toBe(25);
    expect(snapToRange(400, WEIGHT)).toBe(350);
    expect(snapToRange(60, BODY_FAT)).toBe(59.5);
  });

  it('reaches a max off the grid only from nearer the step past it, as Radix does', () => {
    const odd = { min: 0, max: 10.3, step: 1 };
    expect(snapToRange(10.3, odd)).toBe(10);
    expect(snapToRange(10.6, odd)).toBe(10.3);
  });
});

describe('fractionOf', () => {
  it('places a value along the track', () => {
    expect(fractionOf(90, HEIGHT)).toBe(0);
    expect(fractionOf(250, HEIGHT)).toBe(1);
    expect(fractionOf(170, HEIGHT)).toBe(0.5);
  });

  it('pins a value outside the range to an end, and reads nonsense as the start', () => {
    expect(fractionOf(10, HEIGHT)).toBe(0);
    expect(fractionOf(999, HEIGHT)).toBe(1);
    expect(fractionOf(Number.NaN, HEIGHT)).toBe(0);
    expect(fractionOf(5, { min: 5, max: 5, step: 1 })).toBe(0);
  });
});

describe('valueAt', () => {
  // A 324 dp track with a 24 dp thumb: its centre runs from 12 to 312.
  const at = (x: number, range: Range) => valueAt(x, 324, 24, range);

  it('reads the ends under a thumb resting against the ends of the track', () => {
    expect(at(12, HEIGHT)).toBe(90);
    expect(at(0, HEIGHT)).toBe(90);
    expect(at(312, HEIGHT)).toBe(250);
    expect(at(324, HEIGHT)).toBe(250);
  });

  it('picks the step under the finger', () => {
    expect(at(162, HEIGHT)).toBe(170);
    expect(at(162, WEIGHT)).toBe(187.5);
  });

  it('picks the start while the track has no width yet', () => {
    expect(valueAt(100, 0, 24, HEIGHT)).toBe(90);
  });
});

describe('stepFrom', () => {
  it('moves one step from where the value is, as the web does', () => {
    expect(stepFrom(80, 1, WEIGHT)).toBe(80.5);
    expect(stepFrom(80.3, 1, WEIGHT)).toBe(80.8);
    expect(stepFrom(0.3, -1, RATE)).toBe(0.2);
  });

  it('stops at the ends', () => {
    expect(stepFrom(350, 1, WEIGHT)).toBe(350);
    expect(stepFrom(25, -1, WEIGHT)).toBe(25);
    expect(stepFrom(59.5, 1, BODY_FAT)).toBe(59.5);
  });
});

describe('typedValue', () => {
  it('reads either decimal separator', () => {
    expect(typedValue('80,5', 80, WEIGHT)).toBe(80.5);
    expect(typedValue('80.25', 80, WEIGHT)).toBe(80.25);
  });

  it('clamps to the range and rounds to two decimals', () => {
    expect(typedValue('9999', 80, WEIGHT)).toBe(350);
    expect(typedValue('3', 80, WEIGHT)).toBe(25);
    expect(typedValue('80.256', 80, WEIGHT)).toBe(80.26);
  });

  it('keeps the value before typing when nothing readable was typed', () => {
    expect(typedValue('', 80, WEIGHT)).toBe(80);
    expect(typedValue('abc', 80, WEIGHT)).toBe(80);
    expect(typedValue(null, 80, WEIGHT)).toBe(80);
  });

  it('holds a typed value inside the range with clampTo', () => {
    expect(clampTo(-4, RATE)).toBe(0.1);
  });
});

// A clamped number says why it changed (metrifitness.com's "Enter a value from … to …").
describe('typedInRange', () => {
  it('says whether a typed number stays as typed', () => {
    expect(typedInRange('80,5', WEIGHT)).toBe(true);
    expect(typedInRange('25', WEIGHT)).toBe(true);
    expect(typedInRange('350', WEIGHT)).toBe(true);
    expect(typedInRange('9999', WEIGHT)).toBe(false);
    expect(typedInRange('3', WEIGHT)).toBe(false);
  });

  it('reads the number as it commits, to the cent', () => {
    // 350.004 commits as 350: nothing to say.
    expect(typedInRange('350.004', WEIGHT)).toBe(true);
    expect(typedInRange('350.01', WEIGHT)).toBe(false);
  });

  it('says nothing of nothing readable', () => {
    expect(typedInRange('', WEIGHT)).toBeNull();
    expect(typedInRange('abc', WEIGHT)).toBeNull();
    expect(typedInRange(null, WEIGHT)).toBeNull();
  });
});
