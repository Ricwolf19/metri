import { useMemo } from 'react';
import { Text, View } from 'react-native';

import { PICKER_STOPS, ScrollArea, Sheet } from '@/components/ui';
import { META_TEXT } from '@/components/ui/typography';
import { useI18n, useT } from '@/i18n';

import { splitPreview } from '../session.repo';
import type { ScheduledDay } from '../schedule';

import { SplitExercises } from './SplitExercises';

type Props = {
  /** The split to read, with the program week its prescription is for; null when closed. */
  split: { day: ScheduledDay; weekNumber: number; title: string; subtitle: string | null } | null;
  onClose: () => void;
};

/**
 * A split's exercises for this week, to read — not to start. Splits unlock in
 * order on the Train tab, and this is how the ones not up yet stay visible.
 */
export const SplitPreviewSheet = ({ split, onClose }: Props) => {
  const t = useT();
  const { locale } = useI18n();
  // Keyed on the id and week, not the object: the tab rebuilds `split` every render.
  const dayId = split?.day.id ?? null;
  const weekNumber = split?.weekNumber ?? 0;
  const rows = useMemo(
    () => (dayId ? splitPreview(dayId, weekNumber, locale) : []),
    [dayId, weekNumber, locale],
  );
  return (
    <Sheet visible={split !== null} onClose={onClose} snapPoints={PICKER_STOPS}>
      <ScrollArea inSheet>
        <Text className="text-lg font-sans-bold text-ink-50">{split?.title ?? ''}</Text>
        {split?.subtitle ? (
          <Text className="mt-1 text-sm text-ink-300">{split.subtitle}</Text>
        ) : null}
        <Text className={`mt-1 ${META_TEXT}`}>{t('training.previewHint')}</Text>
        <View className="mt-4">
          <SplitExercises rows={rows} onOpenExercise={onClose} />
        </View>
      </ScrollArea>
    </Sheet>
  );
};
