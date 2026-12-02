import { useState } from 'react';
import { Text, View } from 'react-native';

import { BellIcon } from '@/components/icons';
import { IconButton } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { useAuth } from '@/features/auth/auth-context';
import { useT } from '@/i18n';
import { useNumberFormat } from '@/lib/useNumberFormat';
import { tokenHex } from '@/theme/tokens';

import { inboxOpened, useUnreadCount } from '../store';
import { InboxSheet } from './InboxSheet';

/** As quiet as the book and the gear beside it (ink-300); the badge carries the news. */
const BELL_GLYPH = tokenHex('--ink-300');

/** Past this the badge reads "9+": a count is a nudge, not an inventory. */
const BADGE_MAX = 9;

/**
 * The bell in a tab's header row (`TabHeader`, left of the book): the inbox's
 * unread notes and unseen news as a count on a lime badge — the number is
 * drawn and spoken ("Inbox, 3 unread"), never a colour alone — and the inbox
 * sheet behind it. Self-contained: it reads the signed-in lifter itself, and
 * only the inbox's MMKV store — the SQLite reads are the tabs layout's
 * (`useInboxRefresh`).
 */
export const InboxBell = () => {
  const t = useT();
  const { num } = useNumberFormat();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const count = useUnreadCount(userId);
  const [open, setOpen] = useState(false);

  const show = () => {
    // Opening is when the notes are read: they are worked out fresh first.
    inboxOpened();
    setOpen(true);
  };

  return (
    <View>
      <IconButton
        icon={<BellIcon color={BELL_GLYPH} size={18} />}
        onPress={show}
        accessibilityLabel={count ? t('inbox.bellUnread', { count }) : t('inbox.bell')}
      />
      {count > 0 ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute -right-1.5 -top-1.5 min-h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-ink-900 bg-lime-400 px-1"
        >
          <Text
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="font-sans-bold text-[10px] leading-3 text-ink-950"
          >
            {count > BADGE_MAX ? `${num(BADGE_MAX)}+` : num(count)}
          </Text>
        </View>
      ) : null}
      <InboxSheet visible={open} onClose={() => setOpen(false)} userId={userId} />
    </View>
  );
};
