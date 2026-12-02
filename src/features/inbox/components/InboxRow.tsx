import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ExternalLinkIcon, XIcon } from '@/components/icons';
import { Button, ClampedText, IconButton } from '@/components/ui';
import { CONTROL_FONT_SCALE, LEAD_TEXT, META_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

const RIPPLE = { color: PRESS_RIPPLE };

/** A small button's 31.5 dp (`min-h-9`, rem 14) reaches 44 dp with this above and below. */
export const ACTION_SLOP = { top: 7, bottom: 7 };

/** A button under the row: what can be done with it ("Do it", "Mark as read", "Restore"). */
export type RowAction = {
  label: string;
  /** Its spoken name, which names the row too: 'Mark "…" as read'. */
  accessibilityLabel: string;
  onPress: () => void;
  /** The row's main action: drawn as a button, the rest as quiet text buttons. */
  primary?: boolean;
};

type Props = {
  /** The kind's glyph, sized 17. */
  glyph: ReactNode;
  /** What the row is and when: "Insight · 2 Dec 2026", "Step 2 · Done". */
  meta: string;
  title: string;
  body: string;
  /** Not read yet: a dot AND the word (`unreadLabel`) AND a bold title — never the dot alone. */
  unread: boolean;
  /** The word an unread row carries: "Unread" for a note, "New" for news. */
  unreadLabel: string;
  /** The tap opens a web page in the browser. */
  external?: boolean;
  /** Absent: the row only reads (news with nowhere to go, a dismissed note). */
  onOpen?: () => void;
  /** Present: a cross beside the row puts the note away. */
  onDismiss?: () => void;
  /** Buttons under the text, each one reachable on its own by a screen reader. */
  actions?: readonly RowAction[];
};

/**
 * One line of the inbox, a note, a first step or a piece of news: its glyph,
 * what it is and when, the title, two lines of body ("Read more" opens the
 * rest in place), for a page on metri.info that it opens there, and the row's
 * actions under it. A screen reader hears the text as one button, the body in
 * full, then each action and the cross on their own — never nested in it.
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
  actions = [],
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
        <ClampedText lines={2} className={`mt-1 ${LEAD_TEXT}`}>
          {body}
        </ClampedText>
        {external ? (
          <View className="mt-1.5 flex-row items-center gap-1.5">
            <ExternalLinkIcon color={muted} size={13} />
            <Text className={META_TEXT}>{t('inbox.opensWeb')}</Text>
          </View>
        ) : null}
      </View>
    </>
  );

  return (
    <View className="flex-row items-start gap-2 border-b border-ink-700 py-3">
      <View className="min-w-0 flex-1">
        {onOpen ? (
          <Pressable
            onPress={onOpen}
            android_ripple={RIPPLE}
            accessibilityRole="button"
            accessibilityLabel={spoken}
            className="min-h-11 flex-row gap-3"
          >
            {content}
          </Pressable>
        ) : (
          <View accessible accessibilityLabel={spoken} className="flex-row gap-3">
            {content}
          </View>
        )}
        {actions.length ? (
          // Under the text, past the glyph's column.
          <View className="mt-2 flex-row gap-3">
            <View className="w-9" />
            <View className="min-w-0 flex-1 flex-row flex-wrap gap-2">
              {actions.map((action) => (
                <Button
                  key={action.label}
                  label={action.label}
                  accessibilityLabel={action.accessibilityLabel}
                  onPress={action.onPress}
                  variant={action.primary ? 'secondary' : 'ghost'}
                  size="sm"
                  fullWidth={false}
                  hitSlop={ACTION_SLOP}
                />
              ))}
            </View>
          </View>
        ) : null}
      </View>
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
