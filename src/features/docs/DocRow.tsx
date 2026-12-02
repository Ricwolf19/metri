import { useRouter } from 'expo-router';
import { memo } from 'react';
import { Pressable, Text, View } from 'react-native';

import { CheckCircleIcon, ChevronRightIcon } from '@/components/icons';
import { CARD_SLICE } from '@/components/ui';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

import type { DocSection } from './types';

const RIPPLE = { color: PRESS_RIPPLE };

/** Row `index` of `count` as one slice of the section's card: the first rounds
 * the top, the last the bottom (`CARD_SLICE` holds the edge and the fill). */
const slice = (index: number, count: number): string =>
  [
    `border-x ${CARD_SLICE}`,
    index === 0 ? 'rounded-t-card border-t' : '',
    index === count - 1 ? 'rounded-b-card border-b' : '',
  ].join(' ');

type Props = { doc: DocSection; index: number; count: number; read: boolean };

/**
 * One guide on the Guides & tools index, as a slice of its section's card
 * (metri.info's docs index draws the same list): the title, its one-line
 * description, and the read mark — a check where the guide was read to its
 * end, a chevron otherwise, so the state is a shape, never colour alone.
 */
export const DocRow = memo(({ doc, index, count, read }: Props) => {
  const t = useT();
  const router = useRouter();
  const { brand, muted } = useTheme();
  return (
    <View className={slice(index, count)}>
      <Pressable
        onPress={() => router.push({ pathname: '/docs/[id]', params: { id: doc.id } })}
        android_ripple={RIPPLE}
        accessibilityRole="button"
        accessibilityLabel={[doc.title, doc.description, read ? t('docs.read') : '']
          .filter(Boolean)
          .join('. ')}
        className={[
          'min-h-11 flex-row items-center gap-3 py-3.5',
          index > 0 ? 'border-t border-ink-700' : '',
        ].join(' ')}
      >
        <View className="flex-1">
          <Text className="text-lg font-sans-semibold leading-6 text-ink-50">{doc.title}</Text>
          <Text numberOfLines={1} className="mt-0.5 text-sm text-ink-300">
            {doc.description}
          </Text>
        </View>
        {read ? (
          <View className="items-center">
            <CheckCircleIcon color={brand} size={20} />
            <Text className="mt-0.5 font-mono text-[10px] uppercase text-ink-400">
              {t('docs.read')}
            </Text>
          </View>
        ) : (
          <ChevronRightIcon color={muted} size={18} />
        )}
      </Pressable>
    </View>
  );
});
DocRow.displayName = 'DocRow';
