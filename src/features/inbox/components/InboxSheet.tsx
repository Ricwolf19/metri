import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

// Not the form barrel: it loads telemetry, whose Sentry import starts a timer, into every tab
// header (and its tests, which then never exit).
import { useOpenKey } from '@/components/form/useOpenKey';
import { ScrollArea, SegmentedControl, Sheet, type Segment } from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { isTabHref } from '@/features/quick-actions/items';
import { useT } from '@/i18n';
import { openExternal } from '@/lib/open-external';

import type { InboxLink } from '../copy';
import { unreadTasks } from '../start';
import { newsSections, unreadMessages } from '../state';
import { useInboxState } from '../store';
import { whatsNewList } from '../whats-new';
import { MessagesPane } from './MessagesPane';
import { NewsPane } from './NewsPane';

/**
 * Tall from the start, and the same height on either segment: a sheet that
 * hugged its list jumped as the segments switched. Pull up for more.
 */
const INBOX_STOPS = ['75%', '92%'];

type Tab = 'messages' | 'news';

type Props = {
  visible: boolean;
  onClose: () => void;
  userId: string;
};

/**
 * The inbox, opened from the bell: the first steps and the notes metri wrote
 * from the lifter's own data (Messages) and the app's news (What's new), each
 * in Unread, Read and Deleted. Each open is a fresh body (`useOpenKey`), so it
 * starts on the segment with something unread, with Deleted folded and no
 * Undo left from the last visit.
 */
export const InboxSheet = ({ visible, onClose, userId }: Props) => {
  const openKey = useOpenKey(visible);
  return (
    <Sheet visible={visible} onClose={onClose} snapPoints={INBOX_STOPS} fill>
      <InboxBody key={openKey} userId={userId} onClose={onClose} />
    </Sheet>
  );
};

const InboxBody = ({ userId, onClose }: { userId: string; onClose: () => void }) => {
  const t = useT();
  const router = useRouter();
  const { messages, tasks, read, deleted, seen } = useInboxState(userId);
  // Deleted during this visit: drawn in place with Undo until the inbox closes.
  const [visit, setVisit] = useState<ReadonlySet<string>>(() => new Set());

  const news = useMemo(() => whatsNewList(), []);
  const unread =
    unreadMessages(messages, read, deleted).length + unreadTasks(tasks, read, deleted).length;
  const unseen = newsSections(news, seen, deleted).unread.length;
  const [tab, setTab] = useState<Tab>(() => (unread === 0 && unseen > 0 ? 'news' : 'messages'));

  const segments: Segment<Tab>[] = [
    {
      value: 'messages',
      label: unread ? t('inbox.tabMessagesCount', { count: unread }) : t('inbox.tabMessages'),
    },
    {
      value: 'news',
      label: unseen ? t('inbox.tabNewsCount', { count: unseen }) : t('inbox.tabNews'),
    },
  ];

  const follow = (link: InboxLink | null) => {
    if (!link) return;
    // A web page opens over the app: the inbox is still here on the way back.
    if ('url' in link) {
      openExternal(link.url);
      return;
    }
    // The sheet closes first: a Modal stays drawn over a pushed screen. A tab is
    // switched to, never pushed (a second tab tree), and the bell lives on the tabs.
    onClose();
    if (isTabHref(link.href)) router.navigate(link.href);
    else router.push(link.href);
  };

  const onVisit = (ids: readonly string[], gone: boolean) =>
    setVisit((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (gone) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  return (
    <>
      <View className="px-5 pb-3">
        <View className="min-h-11 flex-row items-center">
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="min-w-0 flex-1 text-xl font-sans-bold text-ink-50"
          >
            {t('inbox.title')}
          </Text>
        </View>
        <View className="mt-2">
          <SegmentedControl segments={segments} value={tab} onChange={setTab} />
        </View>
      </View>
      <ScrollArea inSheet>
        {tab === 'messages' ? (
          <MessagesPane userId={userId} visit={visit} onVisit={onVisit} onFollow={follow} />
        ) : (
          <NewsPane userId={userId} visit={visit} onVisit={onVisit} onFollow={follow} />
        )}
      </ScrollArea>
    </>
  );
};
