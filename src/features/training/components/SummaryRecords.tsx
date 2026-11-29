import { Text, View } from 'react-native';

import { StarIcon } from '@/components/icons';
import { Card, SectionLabel } from '@/components/ui';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import type { SessionSummary } from '../session.repo';
import { recordReason, setText } from '../summary-copy';

/**
 * The summary's records: each exercise that set one, its record set and the
 * reason in words — the lines the share card's Records style prints, through
 * the same helpers. Nothing at all when the session set none.
 */
export const SummaryRecords = ({
  exercises,
  unit,
}: {
  exercises: SessionSummary['exercises'];
  unit: Units;
}) => {
  const t = useT();
  const { style } = useNumberFormat();
  const { brand } = useTheme();
  const prs = exercises.filter((e) => e.isPr);
  if (!prs.length) return null;
  return (
    <>
      <SectionLabel label={t('training.summaryPrs')} />
      <Card className="gap-3">
        {prs.map((p) => (
          <View key={p.exerciseId} className="flex-row items-center gap-3">
            <StarIcon color={brand} size={14} />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={2} className="text-sm font-sans-medium text-ink-100">
                {p.name}
              </Text>
              {/* The record set and why it is one — the reason the exercise page gives. */}
              <Text className="mt-0.5 text-xs leading-4 text-ink-400">
                {p.record
                  ? `${setText(p.record, unit, style)} · ${recordReason(p.record, unit, t, style)}`
                  : setText({ weightKg: p.topKg, reps: p.topReps }, unit, style)}
              </Text>
            </View>
          </View>
        ))}
      </Card>
    </>
  );
};
