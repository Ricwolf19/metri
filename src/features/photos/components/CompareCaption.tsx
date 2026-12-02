import { Text, View } from 'react-native';

import { useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';
import { useNumberFormat } from '@/lib/useNumberFormat';
import type { Units } from '@/lib/storage';

import { avgWeightText, phaseLine } from '../format';
import type { ProgressEntry } from '../useProgressLog';
import { ITEM_TITLE, META_TEXT } from '@/components/ui/typography';

/** Under a compared photo: which side it is, its date, and the phase week or weekly average. */
export const CompareCaption = ({
  side,
  entry,
  units,
}: {
  side: string;
  entry: ProgressEntry;
  units: Units;
}) => {
  const t = useT();
  const { dateKey } = useDateFormat();
  const { style } = useNumberFormat();
  const detail = [phaseLine(t, entry.stats), avgWeightText(entry.stats, units, style)]
    .filter(Boolean)
    .join(' · ');
  return (
    <View className="mt-1.5 min-w-0">
      <Text
        numberOfLines={1}
        className="font-mono-medium text-xs uppercase tracking-wider text-brand"
      >
        {side}
      </Text>
      <Text numberOfLines={1} className={ITEM_TITLE}>
        {dateKey(entry.checkin.date)}
      </Text>
      {detail ? (
        <Text numberOfLines={2} className={META_TEXT}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
};
