/**
 * The maths of a stepped range (`RangeField`, metrifitness.com's calculator field):
 * where a value sits on the slider, which value a touch on it picks, one ± step
 * and a typed number committed. The slider's gesture runs the placing and the
 * picking on the UI thread, so those are worklets and call only worklets
 * (`trimFloat` is not one); anywhere else (vitest) they are plain functions.
 */
import { parseDecimal, trimFloat } from '@/lib/numbers';

export type Range = { min: number; max: number; step: number };

/** How many decimals a number is written with: 0.5 → 1, 2.5 → 1, 10 → 0. */
const decimalsOf = (n: number): number => {
  'worklet';
  const text = String(n);
  const dot = text.indexOf('.');
  return dot < 0 ? 0 : text.length - dot - 1;
};

/** `value` held inside the range. */
export const clampTo = (value: number, range: Range): number => {
  'worklet';
  return Math.min(range.max, Math.max(range.min, value));
};

/**
 * The nearest step, counted from the start of the range as the web's slider
 * (Radix) counts it, held inside the range: a max off the grid is never passed,
 * and reached only by a value nearer the step after it (the slider's end on 0…10.3
 * by 1 picks 10). Every calculator's range sits on its grid.
 */
export const snapToRange = (value: number, range: Range): number => {
  'worklet';
  const { min, step } = range;
  const steps = Math.round((value - min) / step);
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  return clampTo(Number((min + steps * step).toFixed(decimals)), range);
};

/** Where `value` sits along the track, 0 … 1; outside the range it pins to an end. */
export const fractionOf = (value: number, range: Range): number => {
  'worklet';
  const span = range.max - range.min;
  if (!(span > 0) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, (value - range.min) / span));
};

/**
 * The value a touch at `x` picks on a track `width` wide whose thumb is `thumb`
 * wide: the thumb's centre travels from `thumb / 2` to `width − thumb / 2`, so
 * the ends of the range sit under a thumb resting against the track's ends.
 */
export const valueAt = (x: number, width: number, thumb: number, range: Range): number => {
  'worklet';
  const travel = width - thumb;
  const along = travel > 0 ? Math.min(1, Math.max(0, (x - thumb / 2) / travel)) : 0;
  return snapToRange(range.min + along * (range.max - range.min), range);
};

/** Two decimals at least: a typed 80.25 keeps its quarter through a ± step. */
const settle = (n: number, step: number): number => trimFloat(n, Math.max(2, decimalsOf(step)));

/**
 * One step up or down from `value`, held inside the range — the ± buttons and a
 * screen reader's swipe. Like the web, a step moves by `step` from where the
 * value is: a typed 80.3 goes to 80.8, not onto the grid.
 */
export const stepFrom = (value: number, direction: 1 | -1, range: Range): number =>
  clampTo(settle(value + direction * range.step, range.step), range);

/** A typed number as it commits, before the range holds it: either decimal separator, to the
 * cent. Nothing readable (an empty field, "abc") is null. */
const typedNumber = (text: string | null): number | null => {
  const typed = text === null ? null : parseDecimal(text);
  return typed === null ? null : Math.round(typed * 100) / 100;
};

/**
 * A typed number committed (on blur, or before a ± step): read with either
 * decimal separator, rounded to two decimals and held inside the range. Nothing
 * readable (an empty field, "abc") keeps `fallback`, the value before typing.
 */
export const typedValue = (text: string | null, fallback: number, range: Range): number => {
  const typed = typedNumber(text);
  return typed === null ? fallback : clampTo(typed, range);
};

/**
 * Whether a typed number lies in the range as it commits: false when committing
 * it moves it to an end (9999 on a range to 350 lands on 350), null when nothing
 * readable was typed.
 */
export const typedInRange = (text: string | null, range: Range): boolean | null => {
  const typed = typedNumber(text);
  return typed === null ? null : typed >= range.min && typed <= range.max;
};
