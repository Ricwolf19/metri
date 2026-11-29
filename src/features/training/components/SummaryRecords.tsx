import { Text, View } from 'react-native';

import { StarIcon } from '@/components/icons';
import { Card, SectionLabel } from '@/components/ui';
import { useT } from '@/i18n';
import type { Units } from '@/lib/storage';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { useTheme } from '@/theme/theme-context';

import type { SessionSummary } from '../session.repo';
import { recordReason, sessionRecords, setText } from '../summary-copy';

/**
 * The summary's records: each exercise that set one, its record set and the
 * reason in words — the list and the lines the share card's Records style
 * prints, through the same helpers. Nothing at all when the session set none.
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
  const records = sessionRecords(exercises);
  if (!records.length) return null;
  return (
    <>
      <SectionLabel label={t('training.summaryPrs')} />
      <Card className="gap-3">
        {records.map((r) => (
          <View key={r.exerciseId} className="flex-row items-center gap-3">
            <StarIcon color={brand} size={14} />
            <View className="min-w-0 flex-1">
              <Text numberOfLines={2} className="text-sm font-sans-medium text-ink-100">
                {r.name}
              </Text>
              {/* The record set and why it is one — the reason the exercise page gives. */}
              <Text className="mt-0.5 text-xs leading-4 text-ink-400">
                {`${setText(r.record, unit, style)} · ${recordReason(r.record, unit, t, style)}`}
              </Text>
            </View>
          </View>
        ))}
      </Card>
    </>
  );
};
