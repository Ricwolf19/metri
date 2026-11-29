import { Text, View } from 'react-native';

import { SparksIcon } from '@/components/icons';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import type { SessionTop } from '../session-report';
import { setText, topExerciseNote } from '../summary-copy';

/**
 * The summary's top exercise: its name, its top set and why it is the top
 * one — the words and the set text the share card's hero carries
 * (`summary-copy.ts`), so the page and the card read the same.
 */
export const SummaryTopExercise = ({ top, unit }: { top: SessionTop; unit: Units }) => {
  const t = useT();
  const { style } = useNumberFormat();
  const { brand } = useTheme();
  return (
    <View className="mt-3 rounded-card border border-brand/30 bg-brand/10 p-5">
      <View className="flex-row items-center gap-2">
        <SparksIcon color={brand} size={16} />
        <Text className="font-mono-medium text-xs uppercase tracking-wider text-accent">
          {t('training.summaryTop')}
        </Text>
      </View>
      <Text numberOfLines={2} className="mt-2 text-lg font-sans-bold text-ink-50">
        {top.name}
      </Text>
      <Text className="mt-0.5 text-sm text-ink-200">
        {setText({ weightKg: top.topKg, reps: top.topReps }, unit, style)}
      </Text>
      <Text className="mt-1 text-sm font-sans-medium text-accent">
        {topExerciseNote(top, unit, t, style)}
      </Text>
    </View>
  );
};
