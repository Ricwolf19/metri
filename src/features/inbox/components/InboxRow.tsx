import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ExternalLinkIcon, XIcon } from '@/components/icons';
import { ClampedText, IconButton } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

const RIPPLE = { color: PRESS_RIPPLE };

type Props = {
  /** The kind's glyph, sized 17. */
  glyph: ReactNode;
  /** What the row is and when: "Insight · 2 Dec 2026". */
  meta: string;
  title: string;
  body: string;
  /** Not read yet: a dot AND the word (`unreadLabel`) AND a bold title — never the dot alone. */
  unread: boolean;
  /** The word an unread row carries: "Unread" for a note, "New" for news. */
  unreadLabel: string;
  /** The tap opens a web page in the browser. */
  external?: boolean;
  /** Absent: the row only reads (news with nowhere to go). */
  onOpen?: () => void;
  /** Present: a cross beside the row puts the note away. */
  onDismiss?: () => void;
};

/**
 * One line of the inbox, a note or a piece of news: its glyph, what it is and
 * when, the title, two lines of body ("Read more" opens the rest in place) and,
 * for a page on metri.info, that it opens there. A screen reader hears the
 * whole row as one button, the body in full.
 */
export const InboxRow = ({
  glyph,
  meta,
  title,
  body,
  unread,
  unreadLabel,
  external = false,
  onOpen,
  onDismiss,
}: Props) => {
  const t = useT();
  const { muted } = useTheme();
  const spoken = [unread ? unreadLabel : '', meta, title, body, external ? t('inbox.opensWeb') : '']
    .filter(Boolean)
    .join('. ');

  const content = (
    <>
      <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-full bg-ink-800">
        {glyph}
      </View>
      <View className="min-w-0 flex-1">
        <View className="flex-row flex-wrap items-center gap-x-1.5">
          {unread ? <View className="h-2 w-2 rounded-full bg-lime-400" /> : null}
          <Text
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="shrink text-xs font-sans-medium text-ink-400"
          >
            {unread ? `${meta} · ${unreadLabel}` : meta}
          </Text>
        </View>
        <Text
          className={[
            'mt-1 text-base leading-6',
            unread ? 'font-sans-bold text-ink-50' : 'font-sans-medium text-ink-200',
          ].join(' ')}
        >
          {title}
        </Text>
        <ClampedText lines={2} className="mt-1 text-sm leading-5 text-ink-400">
          {body}
        </ClampedText>
        {external ? (
          <View className="mt-1.5 flex-row items-center gap-1.5">
            <ExternalLinkIcon color={muted} size={13} />
            <Text className="text-xs text-ink-400">{t('inbox.opensWeb')}</Text>
          </View>
        ) : null}
      </View>
    </>
  );

  return (
    <View className="flex-row items-start gap-2 border-b border-ink-700 py-3">
      {onOpen ? (
        <Pressable
          onPress={onOpen}
          android_ripple={RIPPLE}
          accessibilityRole="button"
          accessibilityLabel={spoken}
          className="min-h-11 flex-1 flex-row gap-3"
        >
          {content}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={spoken} className="flex-1 flex-row gap-3">
          {content}
        </View>
      )}
      {onDismiss ? (
        <IconButton
          icon={<XIcon color={muted} size={16} />}
          onPress={onDismiss}
          accessibilityLabel={t('inbox.dismissNamed', { title })}
        />
      ) : null}
    </View>
  );
};
