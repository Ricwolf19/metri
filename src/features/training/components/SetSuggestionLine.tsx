import { AccessibilityInfo, Pressable, Text, View } from 'react-native';

import { ScrollRow } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import type { EffortMode } from '@/db/schema';
import { useT, type TFunction } from '@/i18n';
import { haptic } from '@/lib/haptics';
import type { NumberStyle } from '@/lib/number-format';
import type { Units } from '@/lib/storage';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';

import { effortTargetText } from '../labels';
import { weightDraft, weightText } from '../set-prefill';
import type { RowPlan, SetSuggestion } from '../set-suggestion';
import { setText } from '../summary-copy';

/** What the live row's suggestion line shows: the hint, the row it is for, the session's effort words. */
export type SuggestionLine = { suggestion: SetSuggestion; row: RowPlan; mode: EffortMode };

type Fill = { weight: string; reps: string };

type Fillable = Extract<SetSuggestion, { kind: 'load' | 'reps' }>;

/** A load or reps hint: something Use can fill. */
const fillable = (s: SetSuggestion): s is Fillable => s.kind === 'load' || s.kind === 'reps';

/** The line with nothing to fill, in words: how to start, or what was last done long ago. */
const noteText = (
  s: Exclude<SetSuggestion, Fillable>,
  t: TFunction,
  format: { dayMonth: (d: Date) => string; unit: Units; style: NumberStyle },
): string => {
  switch (s.kind) {
    case 'firstTime':
      return t('suggest.firstTime', { n: s.aboutReps });
    case 'firstTimeReps':
      return t('suggest.firstTimeReps');
    case 'stale':
      return t('suggest.stale', {
        date: format.dayMonth(new Date(s.at)),
        set: setText(s, format.unit, format.style),
      });
    case 'needsMax':
      return t('suggest.needsMax');
  }
};

/** Where a load or reps hint comes from, in words ("from set 1 today"). */
const basisText = (s: Fillable, row: RowPlan, t: TFunction): string => {
  if (s.rough) return t('suggest.rough');
  switch (s.basis) {
    case 'today':
      return t('suggest.fromToday', { n: s.fromSet ?? 1 });
    case 'history':
      return t('suggest.fromHistory');
    case 'asLastTime':
      return t('suggest.asLastTime');
    case 'cue':
      return t('suggest.sameWeight');
    case 'max':
      // A number var: `t` writes it in the lifter's style.
      return t('suggest.fromMax', { pct: row.effort.kind === 'percent' ? row.effort.value : '' });
  }
};

/**
 * The live row's second line: the set suggestion — a HINT, never a fill.
 * "≈ 62.5 kg × 8 @ RIR 2 · from set 1 today" with a Use button that fills the
 * weight and the reps (never the effort), or, with nothing to fill, how to
 * start. Always one line of fixed height that scrolls sideways, so the row
 * keeps its height from set to set; only the button is pressable (a pressable
 * around the strip would fight its pan).
 */
export const SetSuggestionLine = ({
  suggestion,
  row,
  mode,
  unit,
  onFill,
  disabled = false,
}: SuggestionLine & { unit: Units; onFill: (fill: Fill) => void; disabled?: boolean }) => {
  const t = useT();
  const { dayMonth } = useDateFormat();
  const { style } = useNumberFormat();

  if (!fillable(suggestion)) {
    return (
      <View className="mb-2 min-h-9 justify-center">
        <ScrollRow className="items-center pr-2" surface="sunken">
          <Text numberOfLines={1} className="text-xs text-ink-300">
            {noteText(suggestion, t, { dayMonth, unit, style })}
          </Text>
        </ScrollRow>
      </View>
    );
  }

  // A %1RM row's effort IS the percentage, which the basis already names.
  const effort = suggestion.basis === 'max' ? '' : effortTargetText(row, t, mode);
  const value =
    suggestion.kind === 'load'
      ? t(effort ? 'suggest.loadEffort' : 'suggest.load', {
          weight: weightText(suggestion.weightKg, unit, style),
          unit,
          reps: suggestion.reps,
          effort,
        })
      : t(effort ? 'suggest.repsEffort' : 'suggest.reps', { reps: suggestion.reps, effort });
  const basis = basisText(suggestion, row, t);
  const use = () => {
    haptic('tap');
    // Machine text, as every draft holds a weight; the field shows it in the style.
    onFill({ weight: weightDraft(suggestion.weightKg, unit), reps: String(suggestion.reps) });
    AccessibilityInfo.announceForAccessibility(t('suggest.filled', { value }));
  };

  return (
    <View className="mb-2 min-h-9 flex-row items-center gap-2">
      <View className="min-w-0 flex-1">
        <ScrollRow className="items-center pr-2" surface="sunken">
          <Text numberOfLines={1} className="font-mono-medium text-sm text-ink-100">
            {value}
            <Text className="font-sans text-xs text-ink-400">{` · ${basis}`}</Text>
          </Text>
        </ScrollRow>
      </View>
      {/* 31.5 dp tall (`min-h-9`: rem is 14) plus 7 dp of slop each way: a 44 dp target. */}
      <Pressable
        onPress={use}
        disabled={disabled}
        hitSlop={7}
        accessibilityRole="button"
        accessibilityLabel={t('suggest.useA11y', { value, basis })}
        className="min-h-9 shrink-0 items-center justify-center rounded-field border border-brand/40 px-3"
      >
        <Text
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="text-xs font-sans-semibold text-brand"
        >
          {t('suggest.use')}
        </Text>
      </Pressable>
    </View>
  );
};
