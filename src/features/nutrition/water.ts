import type { ActivityLevel } from '@/db/schema';
import { hydration } from '@/features/calculators/math';
import { parseDecimal } from '@/lib/numbers';

/**
 * Water against a simple daily target. What is drunk is logged a glass at a time
 * (`water_logs`, one row per add); the target is the hydration calculator's: the run the lifter
 * kept there, else the same formula on their weight, else a flat eight glasses.
 */

/** One glass: the quick add's step. */
export const WATER_STEP_ML = 250;

/** Past this, one add is a slip of the finger rather than a drink. */
export const MAX_WATER_ML = 5_000;

/** With no weight to go on: eight glasses of 250 ml. */
export const DEFAULT_WATER_TARGET_ML = 2_000;

/** The activity the hydration calculator opens on, used while the profile names none. */
const DEFAULT_ACTIVITY: ActivityLevel = 'moderate';

const ACTIVITIES: readonly string[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];

const isActivity = (v: unknown): v is ActivityLevel =>
  typeof v === 'string' && ACTIVITIES.includes(v);

export type WaterTarget = {
  ml: number;
  /** Where it came from, which the card says: a kept calculator run, the lifter's weight, or nothing. */
  source: 'calculator' | 'estimate' | 'default';
};

/**
 * The day's target. A kept run is re-read from its INPUTS (weight and activity), never from its
 * rendered value, which is written in the lifter's number style ("3,3"). A run whose inputs do
 * not read falls through to the estimate.
 */
export const waterTarget = ({
  kept,
  weightKg,
  activity,
}: {
  /** The newest kept hydration run's inputs, or null. */
  kept: Readonly<Record<string, number | string>> | null;
  weightKg: number | null;
  activity: ActivityLevel | null;
}): WaterTarget => {
  const keptWeight = Number(kept?.weight);
  if (kept && keptWeight > 0 && isActivity(kept.activity)) {
    return { ml: hydration(keptWeight, kept.activity).ml, source: 'calculator' };
  }
  if (weightKg != null && weightKg > 0) {
    return { ml: hydration(weightKg, activity ?? DEFAULT_ACTIVITY).ml, source: 'estimate' };
  }
  return { ml: DEFAULT_WATER_TARGET_ML, source: 'default' };
};

/** The day's water, in ml: the sum of its adds. */
export const totalMl = (entries: readonly { ml: number }[]): number =>
  entries.reduce((sum, e) => sum + e.ml, 0);

/** A typed amount as ml: a whole, positive number up to `MAX_WATER_ML`; null otherwise. */
export const parseWaterMl = (raw: string): number | null => {
  const ml = parseDecimal(raw);
  return ml != null && ml >= 1 && ml <= MAX_WATER_ML ? Math.round(ml) : null;
};

/** Millilitres as litres for display, to the hundredth (1250 → 1.25). */
export const litres = (ml: number): number => Math.round(ml / 10) / 100;
