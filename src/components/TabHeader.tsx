import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { InboxBell } from '@/features/inbox/components/InboxBell';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { tokenHex } from '@/theme/tokens';

import { HeaderMenu } from './HeaderMenu';
import { BookIcon, FlaskIcon } from './icons';
import { SyncAvatar } from './SyncAvatar';
import { IconButton } from './ui/IconButton';
import { CONTROL_FONT_SCALE, LARGE_TITLE, LEAD_TEXT } from './ui/typography';

/** The book, as quiet as the gear beside it (ink-300). */
const BOOK_GLYPH = tokenHex('--ink-300');

type Props = {
  /** The tab's name: one line, shrinking to fit beside the controls rather than wrapping. */
  title: string;
  /** What the tab is for, full width under the row; it wraps. */
  subtitle?: string;
};

/**
 * A tab screen's first block: its title, and beside it what a tab carries in
 * place of a top bar — the avatar in its sync ring, the beta flask, the book
 * that opens the knowledge base (`/explore`, the quick answers its first
 * entry: owner's call, 2026-12-01, when it left the tab bar) and the menu
 * (last, where its dropdown hangs). A tab has NO top bar: its navigation is
 * the docked bar at the bottom, and this row scrolls away with the content,
 * the way Material's and iOS's large titles do, so the page gets its height
 * back. The floating pill it replaces hid on scroll and
 * cost every tab a 66 dp spacer for four buttons.
 */
export const TabHeader = ({ title, subtitle }: Props) => {
  const router = useRouter();
  const t = useT();
  const { brand } = useTheme();

  return (
    <View className="mb-5 pt-2">
      <View className="min-h-12 flex-row items-center gap-3">
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          maxFontSizeMultiplier={CONTROL_FONT_SCALE}
          className={`min-w-0 flex-1 ${LARGE_TITLE}`}
        >
          {title}
        </Text>
        <View className="shrink-0 flex-row items-center gap-3">
          <SyncAvatar />
          <Pressable
            hitSlop={8}
            onPress={() => router.push('/beta')}
            accessibilityRole="button"
            accessibilityLabel={t('beta.title')}
            className="h-9 w-9 items-center justify-center rounded-full border border-brand/30 bg-brand/10"
          >
            <FlaskIcon color={brand} size={17} />
          </Pressable>
          {/* The inbox: what metri noticed and what's new (features/inbox). */}
          <InboxBell />
          <IconButton
            icon={<BookIcon color={BOOK_GLYPH} size={18} />}
            onPress={() => router.push('/explore')}
            accessibilityLabel={t('explore.title')}
          />
          <HeaderMenu />
        </View>
      </View>
      {subtitle ? <Text className={`mt-1.5 ${LEAD_TEXT}`}>{subtitle}</Text> : null}
    </View>
  );
};
