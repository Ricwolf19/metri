import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';

import { ChevronRightIcon, HistoryIcon } from '@/components/icons';
import { Card, PressableScale } from '@/components/ui';
import { CARD_TITLE, LEAD_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

/**
 * The way into the timeline (`/timeline`), the lifter's whole history day by
 * day, near the top of Metrics (owner's call, 2026-12-03). An entry only: the
 * timeline draws its own days, photos behind their lock included.
 */
export const TimelineCard = () => {
  const t = useT();
  const router = useRouter();
  const { brand, muted } = useTheme();
  const title = t('home.timeline');
  const body = t('metrics.timelineBody');

  return (
    <PressableScale
      onPress={() => router.push('/timeline')}
      accessibilityLabel={`${title}. ${body}`}
      accessibilityHint={t('metrics.timelineOpen')}
      className="mt-3"
    >
      <Card className="flex-row items-center">
        <View className="mr-4 h-11 w-11 items-center justify-center rounded-field bg-brand/15">
          <HistoryIcon color={brand} size={22} />
        </View>
        <View className="min-w-0 flex-1 pr-2">
          <Text className={CARD_TITLE} numberOfLines={1}>
            {title}
          </Text>
          <Text className={`mt-0.5 ${LEAD_TEXT}`}>{body}</Text>
        </View>
        <ChevronRightIcon color={muted} />
      </Card>
    </PressableScale>
  );
};
