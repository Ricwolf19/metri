import type { CalcCardModel, SessionFormat, ShareMetric } from '@/components/ui/share/card-model';
import { PANEL_FIT } from '@/components/ui/share/card-sizes';
import type { Locale, TFunction } from '@/i18n';
import { numberText, type NumberStyle } from '@/lib/number-format';

import { type CalcUnits, scaleOf, shownValue } from './measures';
import { type CalcConfig, type CalcField, type CalcValues, fieldInUse } from './types';
import { calcWebLabel } from './web-link';

/**
 * What a calculator's share card says (owner's call, 2026-12-03, after
 * metrifitness.com's result card): the result as the screen shows it — its number,
 * unit, name and note — the inputs the formula read, in the lifter's units as
 * their fields show them, the result's other rows, and the web page that does
 * the same sum. Plain data, so the copy is tested without a view.
 */

/** The result as `config.compute` gives it. */
type Result = NonNullable<ReturnType<CalcConfig['compute']>>;

/** A field's value as its control shows it: a number in its unit, a select by its option's name. */
const inputText = (
  field: CalcField,
  values: CalcValues,
  units: CalcUnits,
  t: TFunction,
  style: NumberStyle,
): string => {
  const raw = values[field.name];
  if (field.kind === 'number') {
    const scale = scaleOf(field, units);
    const shown = numberText(shownValue(field, Number(raw) || 0, units), style, {
      maxDecimals: 2,
    });
    return scale.unit ? `${shown} ${scale.unit}` : shown;
  }
  const option = field.options.find((o) => o.value === String(raw));
  return option ? t(option.labelKey, option.labelVars) : String(raw ?? '');
};

export const calcShareModel = ({
  config,
  title,
  result,
  values,
  units,
  format,
  locale,
  t,
  style,
}: {
  config: CalcConfig;
  /** The calculator's name, its page's heading. */
  title: string;
  result: Result;
  /** What the maths read: kg and cm (`valuesIn`). */
  values: CalcValues;
  units: CalcUnits;
  format: SessionFormat;
  locale: Locale;
  t: TFunction;
  style: NumberStyle;
}): CalcCardModel => {
  const fit = PANEL_FIT[format];
  // Only what the formula read: a field it ignores (body fat outside Katch-McArdle) says nothing.
  const inputs: ShareMetric[] = config.fields
    .filter((f) => fieldInUse(f, values))
    .slice(0, fit.inputs)
    .map((f) => ({ label: t(f.labelKey), value: inputText(f, values, units, t, style) }));
  const rows: ShareMetric[] = (result.rows ?? []).slice(0, fit.rows).map((r) => ({
    label: r.labelKey ? t(r.labelKey) : (r.label ?? ''),
    value: r.value,
  }));
  return {
    look: 'calc',
    eyebrow: t('calcShare.eyebrow'),
    title,
    footer: calcWebLabel(config.id, locale),
    hero: {
      label: t(result.primaryLabelKey),
      value: result.primaryValue,
      unit: result.primaryUnit,
      note: result.noteKey ? t(result.noteKey, result.noteVars) : undefined,
    },
    inputsLabel: t('calcShare.inputs'),
    inputs,
    rows,
  };
};
