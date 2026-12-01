import type { TranslationKey } from '@/i18n/en';
import type { NumberOptions } from '@/lib/number-format';
import type { Units } from '@/lib/storage';

/**
 * Every calculator the app has: all seventeen of metri.info's, by its own ids
 * (its `CALC_IDS`), so `scripts/sync-docs.ts` turns every guide's link to a web
 * calculator into the in-app one.
 */
export const CALC_IDS = [
  'onerm',
  'tdee',
  'macros',
  'bodyfat',
  'bmi',
  'ffmi',
  'water',
  'plates',
  'idealweight',
  'deficit',
  'protein',
  'leanmass',
  'heartrate',
  'whtr',
  'wilks',
  'calsburned',
  'lbkg',
] as const;

export type CalcId = (typeof CALC_IDS)[number];

const IDS: readonly string[] = CALC_IDS;

export const isCalcId = (value: unknown): value is CalcId =>
  typeof value === 'string' && IDS.includes(value);

/** `labelVars` fill the label's slots; numbers there are written in the lifter's style. */
export type SelectOption = {
  value: string;
  labelKey: TranslationKey;
  labelVars?: Record<string, number>;
};

/** A field that only feeds the result while a sibling select holds one of
 * `values` (body fat in TDEE is Katch-McArdle only). Otherwise it renders
 * disabled, with `reasonKey` saying why. Mirrors metri.info's calculators. */
export type FieldCondition = {
  field: string;
  values: string[];
  reasonKey?: TranslationKey;
};

/** One line under a field (metri.info's `hint`): what the value means, the calculator that
 * finds it (`route`), or a one-tap change to a sibling field (`set`, shown while it differs). */
type FieldHint = {
  key: TranslationKey;
  route?: { id: CalcId; labelKey: TranslationKey };
  set?: { field: string; value: string; labelKey: TranslationKey };
};

/** A number field always has a range: `RangeField` draws its slider over it. */
export type CalcField = (
  | {
      name: string;
      kind: 'number';
      labelKey: TranslationKey;
      unit?: string;
      min: number;
      max: number;
      step?: number;
      default: number;
      /** Common values offered as one-tap chips under the slider. */
      presets?: number[];
      hint?: FieldHint;
    }
  | {
      name: string;
      kind: 'select';
      labelKey: TranslationKey;
      options: SelectOption[];
      default: string;
    }
) & { usedWhen?: FieldCondition };

/** Whether `field` feeds the result for these values (see `FieldCondition`). */
export const fieldInUse = (field: { usedWhen?: FieldCondition }, values: CalcValues): boolean =>
  !field.usedWhen || field.usedWhen.values.includes(String(values[field.usedWhen.field]));

type ResultRow = {
  label?: string;
  labelKey?: TranslationKey;
  value: string;
};

/** Visual for the result panel (see CalcChart). */
export type CalcChart =
  | {
      kind: 'scale';
      value: number;
      min: number;
      max: number;
      segments: { upto: number; color: string; labelKey: TranslationKey }[];
    }
  | {
      kind: 'split';
      segments: { labelKey: TranslationKey; value: number; color: string }[];
    }
  | {
      kind: 'bars';
      max: number;
      bars: {
        labelKey?: TranslationKey;
        label?: string;
        value: number;
        display: string;
        color: string;
        highlight?: boolean;
      }[];
    }
  | {
      kind: 'ring';
      value: number;
      goal: number;
      centerValue: string;
      centerUnit?: string;
      color: string;
    }
  | {
      kind: 'barbell';
      plates: { plate: number; count: number }[];
      /** The rack's unit: a 25 lb plate is not painted as a 25 kg one. */
      unit: Units;
    };

type CalcResult = {
  primaryLabelKey: TranslationKey;
  primaryValue: string;
  primaryUnit?: string;
  rows?: ResultRow[];
  noteKey?: TranslationKey;
  /** Numbers the note names, written in the lifter's style. */
  noteVars?: Record<string, number>;
  chart?: CalcChart;
} | null;

export type CalcValues = Record<string, number | string>;

/** How a result writes its numbers: the lifter's style (`calcFormat`). */
export type CalcFormat = (n: number, options?: NumberOptions) => string;

export type CalcConfig = {
  id: CalcId;
  fields: CalcField[];
  compute: (v: CalcValues, fmt: CalcFormat) => CalcResult;
};
