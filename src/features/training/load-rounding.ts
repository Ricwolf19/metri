import type { Equipment } from '@/db/schema';
import type { Units } from '@/lib/storage';

import type { DumbbellRack } from './dumbbell-rack';
import {
  kgToUnit,
  rackWeights,
  stackPins,
  unitToKg,
  type RowInputMode,
  type StackDetail,
} from './load';

/**
 * The loads a live row can actually make, for the set suggestion: a target is
 * rounded DOWN onto them — a load the lifter cannot hit for the planned reps
 * is worse than one a little light — with a 1 % tolerance, because a whole
 * plate given up for 0.2 % is a rounding artefact, not caution (the estimate
 * itself is ±3 %). Worked in the EQUIPMENT unit, where the plates and the
 * rack are; kg in, kg out. Pure.
 */
export type LoadLadder = {
  /** The heaviest load at most 1 % over `kg`; the lightest when every load is heavier. */
  roundDown: (kg: number) => number;
  /** The next load above `kg` (the heaviest at the top). */
  stepUp: (kg: number) => number;
  /** The next load below `kg` (the lightest at the bottom). */
  stepDown: (kg: number) => number;
  lightestKg: number;
};

const TOLERANCE = 1.01;
/** Slack for "the same load": ladder values are display numbers to two decimals. */
const EPS = 0.001;

/** The smallest plate a commercial rack reliably holds, per side (the sheet's 0.5 kg ones are optional kit). */
const SIDE_STEP: Record<Units, number> = { kg: 1.25, lb: 2.5 };
/** A total nothing describes yet (a cable, an unknown machine, a typed number). */
const TOTAL_STEP: Record<Units, number> = { kg: 2.5, lb: 5 };
const KETTLEBELL_STEP: Record<Units, number> = { kg: 2, lb: 5 };

type Loads = { base: number; step: number } | { values: readonly number[] };

/** A ladder over loads in the display unit, as functions of kg. */
const ladderOver = (loads: Loads, unit: Units): LoadLadder => {
  const toUnit = (kg: number) => kgToUnit(kg, unit);
  const toKg = (v: number) => unitToKg(v, unit);
  if ('values' in loads) {
    const values = [...loads.values].sort((a, b) => a - b);
    // Heaviest first, once: rounding down takes the first load at or under the target.
    const descending = [...values].reverse();
    const first = values[0];
    const last = values[values.length - 1];
    return {
      roundDown: (kg) => toKg(descending.find((v) => v <= toUnit(kg) * TOLERANCE + EPS) ?? first),
      stepUp: (kg) => toKg(values.find((v) => v > toUnit(kg) + EPS) ?? last),
      stepDown: (kg) => toKg(descending.find((v) => v < toUnit(kg) - EPS) ?? first),
      lightestKg: toKg(first),
    };
  }
  const { base, step } = loads;
  const at = (k: number) => base + Math.max(0, k) * step;
  return {
    roundDown: (kg) => toKg(at(Math.floor((toUnit(kg) * TOLERANCE - base) / step + EPS))),
    stepUp: (kg) => toKg(at(Math.floor((toUnit(kg) - base) / step + EPS) + 1)),
    stepDown: (kg) => toKg(at(Math.ceil((toUnit(kg) - base) / step - EPS) - 1)),
    lightestKg: toKg(base),
  };
};

/**
 * What the row can make, by how its number is built (`rowInputMode`): a bar
 * or a plate-loaded machine is its base plus the smallest plate on each side
 * (1.25 kg / 2.5 lb); rack dumbbells are the gym's rack, odd ones included; a
 * described stack is its pins, walked in kg (`stackPins`); a kettlebell goes
 * by 2 kg / 5 lb; anything else (a stack not described yet, a cable, a typed
 * total) by 2.5 kg / 5 lb.
 */
export const loadLadder = (input: {
  mode: RowInputMode;
  equipment: Equipment | null;
  unit: Units;
  rack: DumbbellRack;
  /** A pin stack the lifter has described (an increment above 0). */
  stack: StackDetail | null;
}): LoadLadder => {
  const { mode, equipment, unit, rack, stack } = input;
  const plain = ladderOver({ base: TOTAL_STEP[unit], step: TOTAL_STEP[unit] }, unit);
  if (mode.mode === 'perSide') {
    return ladderOver(
      { base: kgToUnit(mode.baseKg, unit), step: mode.sides * SIDE_STEP[unit] },
      unit,
    );
  }
  if (mode.mode === 'perHand') {
    if (equipment === 'kettlebell') {
      return ladderOver({ base: KETTLEBELL_STEP[unit], step: KETTLEBELL_STEP[unit] }, unit);
    }
    const values = rackWeights(rack, unit);
    return values.length ? ladderOver({ values }, unit) : plain;
  }
  if (stack && stack.incrementKg > 0) {
    const pins = stackPins(stack, unit);
    return pins.length ? ladderOver({ values: pins }, unit) : plain;
  }
  return plain;
};
