import { useState, type RefObject } from 'react';
import { Text, View } from 'react-native';

import { EditIcon } from '@/components/icons';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import type { EffortMode } from '@/db/schema';
import { useT } from '@/i18n';
import { settings, type Units } from '@/lib/storage';
import { useTheme } from '@/theme/theme-context';

import type { Effort } from '../workout-drafts';
import { EffortChip } from './EffortChip';
import { StepGroup } from './StepGroup';

/** The ± jumps on offer: plate-sized for the weight, small for the reps. */
const WEIGHT_STEPS = [0.5, 1, 1.25, 2.5, 5, 10];
const REPS_STEPS = [1, 2, 3, 4, 5];

/**
 * What the bar shows of the row it drives, published by the card in view
 * (`ExerciseCard`'s `onFocusRow`): the live row, or the set under correction.
 */
export type FocusedRow = {
  /** The set's ordinal on the exercise, 1-based, as its row header reads it. */
  setNumber: number;
  /** A logged set reopened for a correction, not the live row. */
  editing: boolean;
  effort: Effort | null;
  /** The row's prescription measures effort: the empty chip is tinted to say so. */
  wantsEffort: boolean;
};

/** What the bar does to that row: the card's own handlers (`useImperativeHandle`). */
export type RowControls = {
  bump: (field: 'weight' | 'reps', delta: number) => void;
  pickEffort: () => void;
};

type Props = {
  row: FocusedRow;
  /** Filled by the card in view; read only when a button is pressed. */
  controlsRef: RefObject<RowControls | null>;
  unit: Units;
  effortMode: EffortMode;
};

/**
 * The session's ± weight, ± reps and effort pick, docked at the bottom of the
 * workout screen (owner's call, 2026-12-01): always in reach, and one bar for
 * whichever row has focus — the caption over it says which ("SET 3", "SET 2 ·
 * EDITING"), so a correction reads as the one thing it drives. One row at the
 * 44 dp floor under a one-line caption; the steps are device settings,
 * remembered across sets and sessions.
 */
export const SessionControlBar = ({ row, controlsRef, unit, effortMode }: Props) => {
  const t = useT();
  const { brand } = useTheme();
  const [weightStep, setWeightStep] = useState(() => settings.getWeightStep());
  const [repsStep, setRepsStep] = useState(() => settings.getRepsStep());
  const caption = row.editing
    ? t('training.setEditing', { n: row.setNumber })
    : t('training.setN', { n: row.setNumber });

  return (
    <View className="px-4 pb-1.5 pt-1.5">
      <View className="mb-1 flex-row items-center gap-1">
        {/* A shape beside the words: a correction is not the live set. */}
        {row.editing ? <EditIcon color={brand} size={10} /> : null}
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="min-w-0 shrink font-mono-medium text-[10px] uppercase leading-3 tracking-wider text-brand"
        >
          {caption}
        </Text>
      </View>
      <View className="flex-row items-center gap-2">
        <StepGroup
          accessibilityLabel={`${t('training.weight')} (${unit})`}
          legend={unit}
          steps={WEIGHT_STEPS}
          step={weightStep}
          onStepChange={(n) => {
            settings.setWeightStep(n);
            setWeightStep(n);
          }}
          onBump={(d) => controlsRef.current?.bump('weight', d)}
        />
        <View className="w-px self-stretch bg-ink-800" />
        <StepGroup
          accessibilityLabel={t('training.reps')}
          legend={t('training.repsShort')}
          steps={REPS_STEPS}
          step={repsStep}
          onStepChange={(n) => {
            settings.setRepsStep(n);
            setRepsStep(n);
          }}
          onBump={(d) => controlsRef.current?.bump('reps', d)}
        />
        <View className="w-px self-stretch bg-ink-800" />
        <EffortChip
          effort={row.effort}
          wantsEffort={row.wantsEffort}
          effortMode={effortMode}
          onPress={() => controlsRef.current?.pickEffort()}
        />
      </View>
    </View>
  );
};
