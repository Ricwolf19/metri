import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScaleIcon, TapeIcon, XIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { BODY_TEXT, CONTROL_FONT_SCALE, LEAD_TEXT } from '@/components/ui/typography';
import { WeighInSheet } from '@/features/body/components/WeighInSheet';
import { owedItems, settlingFlow, type DueItem } from '@/features/metrics/due';
import { useBodyDue } from '@/features/metrics/useBodyDue';
import { dateFromKey } from '@/features/training/dates';
import { useT } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';
import { useTheme } from '@/theme/theme-context';

import { dueHiddenOn, hideDueFor } from '../due-hidden';

type Props = { userId: string; today: string };

/**
 * The weigh-in and the check-in, when one is owed (owner's call, 2026-12-03:
 * "a proper banner so we can fill it in", for the fullest history): under the
 * next training, it names what is owed and since when, in words as well as
 * tone, and its one button opens the flow that settles all of it — the
 * check-in takes the scale too, so an owed check-in opens it; a weigh-in alone
 * opens the quick weigh-in. It goes the moment the reading lands. The cross
 * hides it until tomorrow, never for good.
 */
export const DueBanner = ({ userId, today }: Props) => {
  const t = useT();
  const router = useRouter();
  const { dayMonth } = useDateFormat();
  const { brandContrast, muted } = useTheme();
  const { items, lastWeightKg } = useBodyDue(userId, today);
  const [hiddenOn, setHiddenOn] = useState(dueHiddenOn);
  const [weighing, setWeighing] = useState(false);

  const owed = owedItems(items);
  const flow = settlingFlow(owed);

  // The sheet stays mounted while it closes, even once the weigh-in it saved settled the banner.
  const sheet = (
    <WeighInSheet
      visible={weighing}
      onClose={() => setWeighing(false)}
      userId={userId}
      date={today}
      previousKg={lastWeightKg}
    />
  );
  if (!flow || hiddenOn === today) return sheet;

  const overdue = owed.some((item) => item.status.state === 'overdue');
  const firstOnly = owed.every((item) => item.status.last == null);
  const name = (item: DueItem) => t(item.kind === 'weighIn' ? 'due.weighIn' : 'due.checkIn');
  const line = (item: DueItem) => {
    const { last, state, since } = item.status;
    if (last == null) return t('due.itemFirst', { item: name(item) });
    return state === 'overdue' && since
      ? t('due.itemOverdue', { item: name(item), date: dayMonth(dateFromKey(since)) })
      : t('due.itemToday', { item: name(item) });
  };
  const title =
    owed.length > 1
      ? 'due.titleBoth'
      : flow === 'checkIn'
        ? 'due.titleCheckIn'
        : 'due.titleWeighIn';
  const kicker = overdue ? 'due.kickerOverdue' : firstOnly ? 'due.kickerFirst' : 'due.today';
  const Icon = flow === 'checkIn' ? TapeIcon : ScaleIcon;

  return (
    <>
      <View
        className={[
          'mt-3 rounded-card border p-4',
          overdue ? 'border-amber-500/40 bg-amber-500/10' : 'border-brand/30 bg-brand/10',
        ].join(' ')}
      >
        {/* Room on the right for the cross. */}
        <View className="pr-8">
          <Text
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className={[
              'font-mono-medium text-xs uppercase tracking-wider',
              overdue ? 'text-amber-500' : 'text-brand',
            ].join(' ')}
          >
            {t(kicker)}
          </Text>
          <Text className="mt-1 text-lg font-sans-bold text-ink-50">{t(title)}</Text>
        </View>
        {owed.map((item) => (
          <Text key={item.kind} className={`mt-1 ${BODY_TEXT}`}>
            {line(item)}
          </Text>
        ))}
        <Text className={`mt-1 ${LEAD_TEXT}`}>{t('due.why')}</Text>
        {/* Its own row: a compact button aligns itself to the start, whatever the copy above runs to. */}
        <View className="mt-3 flex-row">
          <Button
            label={t(flow === 'checkIn' ? 'due.checkInCta' : 'body.weighIn')}
            variant="brand"
            fullWidth={false}
            leftIcon={<Icon color={brandContrast} size={16} />}
            onPress={() => (flow === 'checkIn' ? router.push('/body/checkin') : setWeighing(true))}
          />
        </View>
        <Pressable
          onPress={() => {
            hideDueFor(today);
            setHiddenOn(today);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('due.hideToday')}
          className="absolute right-1 top-1 min-h-11 min-w-11 items-center justify-center"
        >
          <XIcon color={muted} size={16} />
        </Pressable>
      </View>
      {sheet}
    </>
  );
};
