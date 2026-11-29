import type { EffortMode, LoadDetail } from '@/db/schema';
import type { TFunction } from '@/i18n';
import { numberText, type NumberStyle } from '@/lib/number-format';
import type { Units } from '@/lib/storage';

import { effortWords } from './labels';
import { isPair } from './load';
import { fromKgHalf } from './progression';
import type { ExerciseRecord } from './records';
import type { SessionTop } from './session-report';
import { weightText } from './set-prefill';

/**
 * The summary's words, shared by the summary screen and the share card so a
 * session reads the same in both. Pure: the copy is the key plus its params.
 */

/**
 * "+4.2 %", "−12 %": a change as a percentage, one decimal under ten. The minus
 * is the typographic one, as on the rest controls.
 */
export const signedPercent = (fraction: number, style: NumberStyle): string => {
  const pct = Math.abs(fraction) * 100;
  const shown = pct < 10 ? Math.round(pct * 10) / 10 : Math.round(pct);
  // The sign of what is SHOWN: a change that rounds away reads "0 %", never "+0 %".
  return `${numberText(fraction < 0 ? -shown : shown, style, { maxDecimals: 1, sign: true })} %`;
};

/** "+120", "−2", "0": a change in a count or a weight, already in the display unit. */
export const signedNumber = (value: number, style: NumberStyle): string =>
  numberText(value, style, { maxDecimals: 2, sign: true });

/**
 * Why a set is a record, in words — the same reason on the summary, the share
 * card and the exercise page: the best estimated max (with it), the heaviest
 * weight ever, or the most reps at a weight (at body weight, for a 0 kg set).
 */
export const recordReason = (
  record: ExerciseRecord,
  unit: Units,
  t: TFunction,
  style: NumberStyle,
): string => {
  if (record.kind === 'e1rm' && record.e1rmKg != null) {
    return t('record.e1rm', { value: weightText(record.e1rmKg, unit, style), unit });
  }
  if (record.kind === 'reps') {
    return record.weightKg > 0
      ? t('record.reps', { weight: weightText(record.weightKg, unit, style), unit })
      : t('record.repsBodyweight');
  }
  return t('record.weight');
};

/**
 * The exercises that set a record, each with it, in logging order: the list the
 * summary prints and the share card's Records style draws, picked once so the
 * two never disagree.
 */
export const sessionRecords = <E extends { record: ExerciseRecord | null }>(
  exercises: readonly E[],
): (E & { record: ExerciseRecord })[] =>
  exercises.flatMap((e) => (e.record ? [{ ...e, record: e.record }] : []));

/** Why the top exercise is the top one: its 8-week progress, its record, or its volume. */
export const topExerciseNote = (
  top: SessionTop,
  unit: Units,
  t: TFunction,
  style: NumberStyle,
): string => {
  if (top.reason === 'progress' && top.gain != null) {
    return t('training.topProgress', { pct: signedPercent(top.gain, style) });
  }
  if (top.reason === 'record' && top.record) return recordReason(top.record, unit, t, style);
  return t('training.topVolume', { volume: fromKgHalf(top.volumeKg, unit), unit });
};

/** "60 kg × 8": a top set as every summary line reads it. */
export const setText = (
  set: { weightKg: number; reps: number },
  unit: Units,
  style: NumberStyle,
): string => `${weightText(set.weightKg, unit, style)} ${unit} × ${set.reps}`;

/**
 * A logged set as the session's rows read it — "2 × 30 kg × 10 @ RIR 2",
 * "60 kg × 8 @ Hard" in simple mode — through the same effort helper.
 */
export const loggedSetText = (
  set: {
    weightKg: number;
    reps: number;
    rir: number | null;
    isFailure: boolean;
    load?: LoadDetail | null;
  },
  unit: Units,
  t: TFunction,
  mode: EffortMode,
  style: NumberStyle,
): string => {
  const twoDumbbells = isPair(set.load);
  const effort = effortWords(set, t, mode);
  return `${twoDumbbells ? '2 × ' : ''}${setText(set, unit, style)}${effort ? ` @ ${effort}` : ''}`;
};
