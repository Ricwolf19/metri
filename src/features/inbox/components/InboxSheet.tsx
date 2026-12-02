import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

// Not the form barrel: it loads telemetry, whose Sentry import starts a timer, into every tab
// header (and its tests, which then never exit).
import { useOpenKey } from '@/components/form/useOpenKey';
import {
  ActivityIcon,
  CheckIcon,
  ExternalLinkIcon,
  SparksIcon,
  TimerIcon,
} from '@/components/icons';
import {
  Button,
  EmptyState,
  ScrollArea,
  SegmentedControl,
  Sheet,
  TextLink,
  type Segment,
} from '@/components/ui';
import { CONTROL_FONT_SCALE } from '@/components/ui/typography';
import { betaLinks } from '@/features/beta/links';
import { isTabHref } from '@/features/quick-actions/items';
import { useI18n, useT } from '@/i18n';
import { announce } from '@/lib/announce';
import { openExternal } from '@/lib/open-external';
import { useDateFormat } from '@/lib/useDateFormat';
import { useTheme } from '@/theme/theme-context';

import { KIND_LABEL, messageCopy, newsLink, targetLink, type InboxLink } from '../copy';
import { inboxList } from '../state';
import { dismissMessage, markMessagesRead, markNewsSeen, useInboxState } from '../store';
import { RULE_META, type InboxKind, type InboxMessage } from '../types';
import { whatsNewList, type WhatsNewItem } from '../whats-new';
import { InboxRow } from './InboxRow';

/**
 * Tall from the start, and the same height on either segment: a sheet that
 * hugged its list jumped as the segments switched. Pull up for more.
 */
const INBOX_STOPS = ['75%', '92%'];

type Tab = 'messages' | 'news';

const KIND_GLYPH: Record<InboxKind, typeof ActivityIcon> = {
  insight: ActivityIcon,
  reminder: TimerIcon,
  news: SparksIcon,
};

type Props = {
  visible: boolean;
  onClose: () => void;
  userId: string;
};

/**
 * The inbox, opened from the bell: the notes metri wrote from the lifter's own
 * data (Messages) and the app's news (What's new). Each open is a fresh body
 * (`useOpenKey`), so it starts on the segment with something unread.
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
  const { locale } = useI18n();
  const router = useRouter();
  const { muted } = useTheme();
  const { dateKey } = useDateFormat();
  const { messages, read, dismissed, seen } = useInboxState(userId);

  const list = useMemo(() => inboxList(messages, dismissed), [messages, dismissed]);
  const news = useMemo(() => whatsNewList(), []);
  const unread = list.filter((m) => !read.has(m.id));
  const unseen = news.filter((n) => !seen.has(n.id));
  // Looking at What's new marks it seen at once (the bell's number drops), but
  // its "New" marks stay on what was new when the inbox opened.
  const [newAtOpen] = useState(() => new Set(unseen.map((n) => n.id)));
  const [tab, setTab] = useState<Tab>(() =>
    unread.length === 0 && unseen.length > 0 ? 'news' : 'messages',
  );
  useEffect(() => {
    if (tab === 'news') markNewsSeen(news.map((n) => n.id));
  }, [tab, news]);

  const segments: Segment<Tab>[] = [
    {
      value: 'messages',
      label: unread.length
        ? t('inbox.tabMessagesCount', { count: unread.length })
        : t('inbox.tabMessages'),
    },
    {
      value: 'news',
      label: unseen.length ? t('inbox.tabNewsCount', { count: unseen.length }) : t('inbox.tabNews'),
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

  const openMessage = (m: InboxMessage) => {
    markMessagesRead([m.id]);
    follow(targetLink(RULE_META[m.rule].target, locale));
  };
  const openNews = (item: WhatsNewItem) => {
    markNewsSeen([item.id]);
    follow(newsLink(item, locale));
  };
  const dismiss = (m: InboxMessage) => {
    dismissMessage(m.id);
    announce(t('inbox.dismissed'));
  };
  const markAll = () => {
    markMessagesRead(list.map((m) => m.id));
    markNewsSeen(news.map((n) => n.id));
    announce(t('inbox.allRead'));
  };

  const newsMeta = (item: WhatsNewItem) =>
    [
      item.kind === 'web' ? t('inbox.web') : '',
      item.version ? t('inbox.version', { version: item.version }) : '',
      dateKey(item.date),
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <>
      <View className="px-5 pb-3">
        <View className="min-h-11 flex-row items-center gap-3">
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            maxFontSizeMultiplier={CONTROL_FONT_SCALE}
            className="min-w-0 flex-1 text-xl font-sans-bold text-ink-50"
          >
            {t('inbox.title')}
          </Text>
          {unread.length + unseen.length > 0 ? (
            <Button
              label={t('inbox.markAllRead')}
              variant="ghost"
              size="sm"
              leftIcon={<CheckIcon color={muted} size={15} />}
              onPress={markAll}
            />
          ) : null}
        </View>
        <View className="mt-2">
          <SegmentedControl segments={segments} value={tab} onChange={setTab} />
        </View>
      </View>
      <ScrollArea inSheet>
        {tab === 'messages' ? (
          list.length ? (
            list.map((m) => {
              const { kind, target } = RULE_META[m.rule];
              const Glyph = KIND_GLYPH[kind];
              const { title, body } = messageCopy(m, t);
              return (
                <InboxRow
                  key={m.id}
                  glyph={<Glyph color={muted} size={17} />}
                  meta={`${t(KIND_LABEL[kind])} · ${dateKey(m.date)}`}
                  title={title}
                  body={body}
                  unread={!read.has(m.id)}
                  unreadLabel={t('inbox.unread')}
                  external={'url' in targetLink(target, locale)}
                  onOpen={() => openMessage(m)}
                  onDismiss={() => dismiss(m)}
                />
              );
            })
          ) : (
            <EmptyState hint={t('inbox.empty')} />
          )
        ) : (
          <>
            {news.map((item) => {
              const link = newsLink(item, locale);
              const Glyph = item.kind === 'web' ? ExternalLinkIcon : SparksIcon;
              return (
                <InboxRow
                  key={item.id}
                  glyph={<Glyph color={muted} size={17} />}
                  meta={newsMeta(item)}
                  title={item.copy[locale].title}
                  body={item.copy[locale].body}
                  unread={newAtOpen.has(item.id)}
                  unreadLabel={t('inbox.new')}
                  external={link != null && 'url' in link}
                  onOpen={link ? () => openNews(item) : undefined}
                />
              );
            })}
            <View className="mt-4 min-h-11 justify-center">
              <TextLink
                label={t('inbox.allReleases')}
                onPress={() => openExternal(betaLinks.releases)}
                size="base"
              />
            </View>
          </>
        )}
      </ScrollArea>
    </>
  );
};
