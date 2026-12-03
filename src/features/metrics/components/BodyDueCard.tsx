import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { ITEM_TITLE, META_TEXT } from '@/components/ui/typography';
import { dateFromKey } from '@/features/training/dates';
import { useT, type TranslationKey } from '@/i18n';
import { useDateFormat } from '@/lib/useDateFormat';

import type { DueItem, DueStatus } from '../due';

/** The state's ink: owed reads in the accent (overdue in amber), settled in the lead's ink — always with its words. */
const TONE: Record<DueStatus['state'], string> = {
  due: 'text-brand',
  overdue: 'text-amber-500',
  ok: 'text-ink-300',
  off: 'text-ink-300',
};

const NAME: Record<DueItem['kind'], TranslationKey> = {
  weighIn: 'due.weighIn',
  checkIn: 'due.checkIn',
};

type Props = {
  /** `useBodyDue`'s items, weigh-in first. */
  items: readonly DueItem[];
  onWeighIn: () => void;
  onCheckIn: () => void;
};

/**
 * The weigh-in and the check-in at the head of the Metrics body section
 * (owner's call, 2026-12-03: an important part of Metrics, so the history stays
 * whole): each says where it stands in words — due today, overdue since a day,
 * up to date, never logged — the last reading and the next day asked for, with
 * the button that logs it. Readings only: no photo is read here (the progress
 * photos sit behind the privacy lock).
 */
export const BodyDueCard = ({ items, onWeighIn, onCheckIn }: Props) => {
  const t = useT();
  const { dayMonth } = useDateFormat();
  const day = (key: string) => dayMonth(dateFromKey(key));

  const statusText = ({ state, last, since }: DueStatus): string => {
    if (state === 'off') return t('due.off');
    if (last == null) return t('due.never');
    if (state === 'overdue' && since) return t('due.overdueSince', { date: day(since) });
    return t(state === 'due' ? 'due.today' : 'due.onTrack');
  };

  return (
    <Card className="mb-3">
      {items.map(({ kind, status }, i) => {
        const owed = status.state === 'due' || status.state === 'overdue';
        const meta = [
          status.last ? t('due.last', { date: day(status.last) }) : null,
          status.state === 'ok' && status.next ? t('due.next', { date: day(status.next) }) : null,
        ].filter(Boolean);
        return (
          <View
            key={kind}
            className={[
              'flex-row items-center',
              i > 0 ? 'mt-3 border-t border-ink-700 pt-3' : '',
            ].join(' ')}
          >
            <View className="min-w-0 flex-1 pr-3">
              <Text className={ITEM_TITLE}>{t(NAME[kind])}</Text>
              <Text className={`mt-0.5 text-sm leading-5 ${TONE[status.state]}`}>
                {statusText(status)}
              </Text>
              {meta.length ? (
                <Text className={`mt-0.5 ${META_TEXT}`}>{meta.join(' · ')}</Text>
              ) : null}
            </View>
            {/* Its own box: a compact button aligns itself to the top of a row. */}
            <View>
              <Button
                label={t(kind === 'weighIn' ? 'body.weighIn' : 'due.checkInCta')}
                variant={owed ? 'brand' : 'secondary'}
                fullWidth={false}
                onPress={kind === 'weighIn' ? onWeighIn : onCheckIn}
              />
            </View>
          </View>
        );
      })}
    </Card>
  );
};
