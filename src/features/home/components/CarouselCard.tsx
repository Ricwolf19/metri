import type { ComponentType } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ChevronRightIcon, XIcon, type IconProps } from '@/components/icons';
import { Card } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';

type Props = {
  /** What kind of card this is, one short word or two: "Guide", "Tip", "News". */
  kicker: string;
  Icon: ComponentType<IconProps>;
  title: string;
  body?: string;
  /** The card's one action — the whole card is its target; none = a card to read. */
  action?: { label: string; onPress: () => void };
  /** Puts the card away for a while (a promo's snooze). */
  onDismiss?: () => void;
};

/**
 * One page of Home's carousel: a kicker that says what it is, a title, a line
 * or two, and its action spelled out at the foot. The whole card is the
 * target; a promo also carries a cross that puts it away. It fills its page,
 * so every card in the row is as tall as the tallest.
 */
export const CarouselCard = ({ kicker, Icon, title, body, action, onDismiss }: Props) => {
  const t = useT();
  const { brand, muted } = useTheme();

  const content = (
    <>
      <View className={['flex-row items-center gap-2', onDismiss ? 'pr-8' : ''].join(' ')}>
        <View className="h-8 w-8 items-center justify-center rounded-full bg-brand/15">
          <Icon color={brand} size={16} />
        </View>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className="shrink font-mono-medium text-xs uppercase tracking-wider text-ink-400"
        >
          {kicker}
        </Text>
      </View>
      <Text className="mt-3 text-base font-sans-semibold text-ink-50">{title}</Text>
      {body ? <Text className="mt-1 text-sm leading-5 text-ink-400">{body}</Text> : null}
      {action ? (
        // At the foot whatever the copy above runs to, so every card's action sits on one line.
        <View className="mt-auto flex-row items-center gap-1 pt-3">
          <Text
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="shrink text-sm font-sans-semibold text-accent"
          >
            {action.label}
          </Text>
          <ChevronRightIcon color={brand} size={14} />
        </View>
      ) : null}
    </>
  );

  return (
    <Card padded={false} className="flex-1">
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={[kicker, title, body].filter(Boolean).join('. ')}
          accessibilityHint={action.label}
          className="flex-1 p-5"
        >
          {content}
        </Pressable>
      ) : (
        <View accessible className="flex-1 p-5">
          {content}
        </View>
      )}
      {onDismiss ? (
        <Pressable
          onPress={onDismiss}
          accessibilityRole="button"
          accessibilityLabel={t('home.hideCard')}
          className="absolute right-1 top-1 min-h-11 min-w-11 items-center justify-center"
        >
          <XIcon color={muted} size={16} />
        </Pressable>
      ) : null}
    </Card>
  );
};
