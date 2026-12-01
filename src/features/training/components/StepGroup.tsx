import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { MinusIcon, PlusIcon } from '@/components/icons';
import { ScrollRow } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

type Props = {
  /** What this pair changes, for screen readers, e.g. "Weight (kg)". */
  accessibilityLabel: string;
  /**
   * What it changes, in a word under the step ("kg", "reps"): the docked bar
   * sits away from the fields it drives, so the pair names its own number.
   */
  legend?: string;
  step: number;
  /** The sizes the long-press picker offers; whole numbers 1–10 by default. */
  steps?: readonly number[];
  onStepChange: (step: number) => void;
  onBump: (delta: number) => void;
};

/**
 * Steps beyond ten are faster to type than to tap, so the picker stops there
 * and the keyboard takes over.
 */
const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** 44 dp tall at least: the bar sits under a thumb mid-set. */
const BTN =
  'min-h-11 flex-1 items-center justify-center rounded-field border border-ink-700 bg-ink-800';

/**
 * A −/+ pair showing its own step between the buttons, its legend under the
 * step. Holding either button unlocks the step: the row becomes a strip of
 * sizes, and picking one locks it back in. The step is remembered, because a
 * lifter's plate jump does not change between sets.
 */
export const StepGroup = ({
  accessibilityLabel: label,
  legend,
  step,
  steps = STEPS,
  onStepChange,
  onBump,
}: Props) => {
  const t = useT();
  const { num } = useNumberFormat();
  const { brand, muted } = useTheme();
  const [picking, setPicking] = useState(false);

  return (
    <View className="flex-1">
      {picking ? (
        <View className="min-h-11 justify-center">
          <ScrollRow className="gap-1">
            {steps.map((n) => (
              <Pressable
                key={n}
                onPress={() => {
                  onStepChange(n);
                  setPicking(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={t('training.stepSize', { n })}
                accessibilityState={{ selected: n === step }}
                className={[
                  'min-h-11 min-w-11 shrink-0 items-center justify-center rounded-field border px-1.5',
                  n === step ? 'border-brand/50 bg-brand/15' : 'border-ink-700 bg-ink-800',
                ].join(' ')}
              >
                <Text
                  maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                  className={[
                    'text-xs font-sans-semibold',
                    n === step ? 'text-brand' : 'text-ink-300',
                  ].join(' ')}
                >
                  {num(n)}
                </Text>
              </Pressable>
            ))}
          </ScrollRow>
        </View>
      ) : (
        <View className="flex-row items-center gap-1">
          <Pressable
            onPress={() => onBump(-step)}
            onLongPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel={`${label} −${num(step)}`}
            accessibilityHint={t('training.stepHint')}
            className={BTN}
          >
            <MinusIcon color={muted} size={15} />
          </Pressable>

          {/* As tall as the ± beside it; the width is all the bar can spare. */}
          <Pressable
            onPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel={t('training.stepSize', { n: step })}
            className="min-h-11 min-w-8 items-center justify-center px-0.5"
          >
            <Text
              maxFontSizeMultiplier={CONTROL_FONT_SCALE}
              className="text-xs font-sans-bold text-brand"
            >
              {num(step)}
            </Text>
            {legend ? (
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className="font-mono-medium text-[9px] uppercase leading-3 tracking-wider text-ink-400"
              >
                {legend}
              </Text>
            ) : null}
          </Pressable>

          <Pressable
            onPress={() => onBump(step)}
            onLongPress={() => setPicking(true)}
            accessibilityRole="button"
            accessibilityLabel={`${label} +${num(step)}`}
            accessibilityHint={t('training.stepHint')}
            className={BTN}
          >
            <PlusIcon color={brand} size={15} />
          </Pressable>
        </View>
      )}
    </View>
  );
};
