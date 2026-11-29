import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useAuth } from '@/features/auth/auth-context';
import { SyncPanel } from '@/features/sync/SyncPanel';
import { SYNC_STATE_KEY, SyncRing } from '@/features/sync/SyncRing';
import { useSyncState } from '@/features/sync/useSyncState';
import { useT } from '@/i18n';
import { useTheme } from '@/theme/theme-context';
import { tokenHex } from '@/theme/tokens';

import { HeaderMenu } from './HeaderMenu';
import { FlaskIcon, HelpIcon } from './icons';
import { Avatar } from './ui/Avatar';
import { IconButton } from './ui/IconButton';
import { CONTROL_FONT_SCALE } from './ui/typography';

/** The help glyph, as quiet as the gear beside it (ink-300). */
const HELP_GLYPH = tokenHex('--ink-300');

/** The avatar in its sync ring — the app's only sync signal — opening the panel that explains it. */
const SyncAvatar = () => {
  const t = useT();
  const { user } = useAuth();
  const syncState = useSyncState();
  const [open, setOpen] = useState(false);
  if (!user) return null;
  // The ring's colour is the only sync signal on screen; its name says the same.
  const label =
    syncState === 'off'
      ? t('topbar.sync')
      : t('topbar.syncState', { state: t(SYNC_STATE_KEY[syncState]) });
  return (
    <>
      <Pressable
        hitSlop={8}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <SyncRing size={28} gap={2}>
          <Avatar uri={user.avatarUri} size={28} />
        </SyncRing>
      </Pressable>
      <SyncPanel visible={open} onClose={() => setOpen(false)} />
    </>
  );
};

type Props = {
  /** The tab's name: one line, shrinking to fit beside the controls rather than wrapping. */
  title: string;
  /** What the tab is for, full width under the row; it wraps. */
  subtitle?: string;
};

/**
 * A tab screen's first block: its title, and beside it what a tab carries in
 * place of a top bar — the avatar in its sync ring, the beta flask, the quick
 * answers and the menu (last, where its dropdown hangs). A tab has NO top
 * bar: its navigation is the docked bar at the bottom, and this row scrolls
 * away with the content, the way Material's and iOS's large titles do, so the
 * page gets its height back. The floating pill it replaces hid on scroll and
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
          className="min-w-0 flex-1 font-sans-bold text-[28px] leading-9 text-ink-50"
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
          <IconButton
            icon={<HelpIcon color={HELP_GLYPH} size={18} />}
            onPress={() => router.push('/faq')}
            accessibilityLabel={t('faq.title')}
          />
          <HeaderMenu />
        </View>
      </View>
      {subtitle ? <Text className="mt-1.5 text-sm leading-5 text-ink-400">{subtitle}</Text> : null}
    </View>
  );
};
