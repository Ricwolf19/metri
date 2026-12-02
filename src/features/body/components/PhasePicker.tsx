import { Pressable, Text, View } from 'react-native';

import { CheckCircleIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import type { BodyPhase } from '@/db/schema';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

const PHASES: readonly BodyPhase[] = ['cut', 'maintain', 'recomp', 'bulk'];
const RIPPLE = { color: PRESS_RIPPLE };

type Props = {
  value: BodyPhase;
  onChange: (phase: BodyPhase) => void;
  /** The phase body fat points to, tagged "Suggested"; null without a reading. */
  suggested: BodyPhase | null;
};

/**
 * The four phases as a list to choose from, each with what it does, so the choice is read
 * rather than guessed from a one-word segment. The chosen one carries a check and a lime edge
 * (shape first, colour second); the one body fat points to is tagged in the informational
 * sky, a suggestion and never the selection.
 */
export const PhasePicker = ({ value, onChange, suggested }: Props) => {
  const t = useT();
  const { brand } = useTheme();
  return (
    <View accessibilityRole="radiogroup" className="gap-2">
      {PHASES.map((phase) => {
        const chosen = phase === value;
        return (
          <Pressable
            key={phase}
            onPress={() => {
              // The chosen one stays as it is: re-picking it is no change.
              if (chosen) return;
              haptic('tick');
              onChange(phase);
            }}
            android_ripple={RIPPLE}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            className={[
              'min-h-11 flex-row items-start gap-3 overflow-hidden rounded-card border px-4 py-3.5',
              chosen ? 'border-lime-400 bg-ink-800' : 'border-ink-600 bg-ink-800',
            ].join(' ')}
          >
            <View className="min-w-0 flex-1">
              <View className="flex-row flex-wrap items-center gap-2">
                <Text
                  maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                  className="text-base font-sans-bold text-ink-50"
                >
                  {t(`goal.phase.${phase}`)}
                </Text>
                {phase === suggested ? (
                  <View className="rounded-full border border-info/30 bg-info/10 px-2 py-0.5">
                    <Text
                      maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                      className="text-xs font-sans-semibold text-info"
                    >
                      {t('goal.suggested')}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="mt-1 text-sm leading-5 text-ink-300">
                {t(`goal.about.${phase}`)}
              </Text>
            </View>
            {/* A ring for every option, filled with a check on the chosen one. */}
            {chosen ? (
              <CheckCircleIcon color={brand} size={22} />
            ) : (
              <View className="h-[22px] w-[22px] rounded-full border-2 border-ink-600" />
            )}
          </Pressable>
        );
      })}
    </View>
  );
};
