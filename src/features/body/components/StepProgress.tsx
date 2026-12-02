import { Pressable, Text, View } from 'react-native';

import { CheckIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

type Props = {
  /** Each step's short name, in order. */
  labels: readonly string[];
  /** The step on screen, from 0. */
  current: number;
  /** The furthest step reached: any step up to it can be opened again. */
  reached: number;
  onJump: (index: number) => void;
};

/**
 * Where a step-by-step flow is: "Step 2 of 4" in words, then one segment per step with its
 * name under it. A finished step carries a check, the step on screen is bold and every step
 * up to the furthest reached opens with a tap — state is said by shape and weight, never by
 * the lime fill alone.
 */
export const StepProgress = ({ labels, current, reached, onJump }: Props) => {
  const t = useT();
  const { brand } = useTheme();
  const total = labels.length;
  return (
    <View>
      <Text
        maxFontSizeMultiplier={CONTROL_FONT_SCALE}
        className="text-sm font-sans-semibold text-accent"
      >
        {t('goal.stepCount', { n: current + 1, total })}
      </Text>
      <View className="mt-2 flex-row gap-1.5">
        {labels.map((label, i) => {
          const done = i < current;
          const here = i === current;
          const open = i <= reached && !here;
          return (
            <Pressable
              key={label}
              disabled={!open}
              onPress={() => onJump(i)}
              hitSlop={{ top: 6, bottom: 6 }}
              accessibilityRole="button"
              accessibilityState={{ selected: here, disabled: !open }}
              accessibilityLabel={t('goal.stepName', { n: i + 1, total, name: label })}
              className="min-h-11 min-w-0 flex-1 justify-start pt-1"
            >
              <View
                className={['h-1.5 rounded-full', i <= current ? 'bg-lime-400' : 'bg-ink-700'].join(
                  ' ',
                )}
              />
              <View className="mt-1.5 flex-row items-center gap-1">
                {done ? <CheckIcon color={brand} size={12} /> : null}
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                  className={[
                    'min-w-0 shrink text-xs',
                    here ? 'font-sans-bold text-ink-50' : 'text-ink-400',
                  ].join(' ')}
                >
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
