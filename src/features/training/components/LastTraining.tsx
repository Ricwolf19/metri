import { Pressable, Text, View } from 'react-native';

import { FlameIcon } from '@/components/icons';
import { SCREEN_GUTTER, ScrollRow } from '@/components/ui';
import { META_TEXT } from '@/components/ui/typography';
import type { EffortMode, SetLog } from '@/db/schema';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import { effortMark, routineDisplayName } from '../labels';
import { describeLoad, isPair } from '../load';
import { loggedSetLabel } from '../session-a11y';
import type { PreviousSession } from '../session.repo';
import { weightText } from '../set-prefill';
import { WeightText } from './WeightButton';

/**
 * The previous performance of THIS exercise (`previousSessionSets`: this
 * split of the phase first, then the phase, then anywhere): every working set
 * as weight × reps and its effort ("@2", "@ Hard" in simple mode, the flame for
 * a set to failure), plus how the load was built when a set carries that
 * detail. Sets from another phase say which ("Last training · Phase 1"), so the
 * first week of a phase never passes the last one's numbers off as its own;
 * sets from another program say only that ("Last training · another program"):
 * its phase names would read as this plan's. A weight opens the picture of
 * that set's load.
 */
export const LastTraining = ({
  previous,
  unit,
  effortMode,
  onSetPress,
}: {
  previous: PreviousSession;
  unit: Units;
  /** How this session reads effort (`effortModeFor`): simple mode reads every set as its band. */
  effortMode: EffortMode;
  /** A set's weight opens its picture. */
  onSetPress?: (set: SetLog) => void;
}) => {
  const t = useT();
  const { danger } = useTheme();
  const { dayMonth } = useDateFormat();
  const { style } = useNumberFormat();
  const withLoad = previous.sets.find((s) => s.load && s.load.kind !== 'dumbbell');
  const caption = [
    t('training.lastTraining'),
    previous.otherProgram
      ? t('training.lastTrainingOtherProgram')
      : previous.otherPhase
        ? routineDisplayName(previous.otherPhase, t)
        : null,
    dayMonth(previous.finishedAt),
  ];
  return (
    <View className="mt-2">
      <Text className={META_TEXT}>{caption.filter(Boolean).join(' · ')}</Text>
      <View className="mt-1">
        {/* The session's exercise page sits straight on the screen: through its px-5. */}
        <ScrollRow className="gap-1.5" bleed={SCREEN_GUTTER}>
          {previous.sets.map((s, i) => {
            const twoDumbbells = isPair(s.load);
            const effort = effortMark(s, t, effortMode);
            // The whole chip opens the picture: a 44 dp target, and ONE element that
            // reads the set whole ("Set 1: 60 kg, 8 reps, 2 in reserve"), not "60 kg".
            return (
              <Pressable
                key={s.id}
                onPress={onSetPress ? () => onSetPress(s) : undefined}
                disabled={!onSetPress}
                accessibilityRole={onSetPress ? 'button' : undefined}
                accessibilityLabel={loggedSetLabel(
                  {
                    n: i + 1,
                    weight: weightText(s.weightKg, unit, style),
                    unit,
                    reps: s.reps,
                    twoDumbbells,
                    effort: { rir: s.rir, failure: s.isFailure },
                  },
                  t,
                  effortMode,
                )}
                accessibilityHint={onSetPress ? t('training.tapToSeeLoad') : undefined}
                className="min-h-11 shrink-0 flex-row items-center rounded-field bg-ink-800 px-2.5 active:bg-ink-700"
              >
                {twoDumbbells ? <Text className={META_TEXT}>2 × </Text> : null}
                <WeightText kg={s.weightKg} unit={unit} tappable={!!onSetPress} />
                <Text className={META_TEXT}> × {s.reps}</Text>
                {/* The effort rides on the same line, so the chip never grows. */}
                {effort?.failure ? (
                  <View className="ml-1">
                    <FlameIcon color={danger} size={12} />
                  </View>
                ) : effort ? (
                  <Text className="text-xs font-sans-semibold text-ink-200"> {effort.text}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollRow>
      </View>
      {withLoad?.load ? (
        <Text className={`mt-1 ${META_TEXT}`}>
          {describeLoad(withLoad.load, unit, style).parts}
        </Text>
      ) : null}
    </View>
  );
};
