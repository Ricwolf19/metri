import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { ListIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import {
  BadgeRow,
  Deferred,
  IconButton,
  Screen,
  SCREEN_GUTTER,
  Skeleton,
  TOP_BAR_GAP,
  useScrollEdge,
} from '@/components/ui';
import { getDocById, getDocs, type DocSection } from '@/features/docs';
import { docNeighbours } from '@/features/docs/catalog';
import { DocMarkdown } from '@/features/docs/DocMarkdown';
import { DocPager } from '@/features/docs/DocPager';
import { docOutline, docSections } from '@/features/docs/doc-sections';
import { OnThisPageButton, OnThisPageSheet } from '@/features/docs/OnThisPage';
import { openContentLink } from '@/features/docs/openContentLink';
import { markDocRead } from '@/features/docs/read-marks';
import { TopicBrowser } from '@/features/docs/TopicBrowser';
import { CATEGORY_LABEL } from '@/features/explore/topics';
import { useI18n } from '@/i18n';
import { tokenHex } from '@/theme/tokens';

/** The browse glyph, as strong as the bar's back chevron. */
const BAR_GLYPH = tokenHex('--ink-100');
/** Room left above a section's heading when the page jumps to it. */
const JUMP_MARGIN = 8;

/** What the first section's place holds until it mounts: a few lines of text, not a blank card. */
const BodySkeleton = () => (
  <View className="gap-2.5">
    <Skeleton className="h-4 w-11/12" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-4/5" />
    <Skeleton className="mt-3 h-24 w-full" />
    <Skeleton className="h-4 w-3/4" />
  </View>
);

/** A `#section` link inside the guide itself: scrolled to, never pushed. */
const ownSection = (href: string, id: string): string | null => {
  const match = /^(?:(?:\/es)?\/docs\/([^#/]+))?#(.+)$/.exec(href);
  return match && (!match[1] || match[1] === id) ? match[2] : null;
};

/**
 * One guide, read like a page of metri.info's docs (owner's call, 2026-12-01):
 * its section in the bar, a big title with its description under it, the
 * tags, "On this page", the body, then the guides before and after it in its
 * section. The bar's list glyph opens every guide as a tree (`TopicBrowser`).
 * A `section` param (from the browser or a `#` link) scrolls to that `##`
 * once it is laid out, and reaching the end of the body marks the guide read.
 */
const GuidePage = ({ doc, section }: { doc: DocSection; section?: string }) => {
  const { locale, t } = useI18n();
  const router = useRouter();
  const edge = useScrollEdge();
  const scrollRef = useRef<ScrollView>(null);
  const [browsing, setBrowsing] = useState(false);
  const [contents, setContents] = useState(false);

  const pieces = useMemo(() => docSections(doc.body), [doc.body]);
  const outline = useMemo(() => docOutline(doc.body), [doc.body]);
  const { prev, next } = useMemo(() => docNeighbours(getDocs(locale), doc.id), [locale, doc.id]);

  // Where each piece of the body sits in the scroll content once it has
  // mounted (they mount a frame apart), and the window onto it.
  const spots = useRef(new Map<number, { y: number; height: number }>());
  const view = useRef({ offset: 0, height: 0 });
  // A jump waits for its piece and every piece above it to be laid out.
  const pending = useRef<number | null>(
    outline.find((heading) => heading.slug === section)?.index ?? null,
  );

  const laidOutThrough = (index: number) =>
    Array.from({ length: index + 1 }, (_, i) => spots.current.has(i)).every(Boolean);

  const scrollToPiece = (index: number, animated: boolean) => {
    const spot = spots.current.get(index);
    if (spot) scrollRef.current?.scrollTo({ y: Math.max(0, spot.y - JUMP_MARGIN), animated });
  };

  // Read = the end of the body has been on screen, never just opened.
  const checkRead = () => {
    const last = spots.current.get(pieces.length - 1);
    if (!last || !laidOutThrough(pieces.length - 1)) return;
    if (view.current.offset + view.current.height >= last.y + last.height) markDocRead(doc.id);
  };

  const settle = () => {
    const target = pending.current;
    if (target !== null && laidOutThrough(target)) {
      pending.current = null;
      scrollToPiece(target, false);
    }
    checkRead();
  };

  const jump = (slug: string) => {
    if (!slug) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const heading = outline.find((h) => h.slug === slug);
    if (!heading) return;
    if (laidOutThrough(heading.index)) scrollToPiece(heading.index, true);
    else pending.current = heading.index;
  };

  const onPieceLayout = (index: number) => (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    spots.current.set(index, { y, height });
    settle();
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    edge.onScroll(e);
    view.current.offset = e.nativeEvent.contentOffset.y;
    checkRead();
  };

  const onLinkPress = (href: string) => {
    const slug = ownSection(href, doc.id);
    if (slug) {
      jump(slug);
      return false;
    }
    return openContentLink(href, router, t);
  };

  return (
    <Screen
      scrollEdge={edge}
      header={
        <TopBar
          showBack
          title={t(CATEGORY_LABEL[doc.category])}
          right={
            <IconButton
              icon={<ListIcon color={BAR_GLYPH} size={18} />}
              onPress={() => setBrowsing(true)}
              accessibilityLabel={t('docs.browse')}
            />
          }
        />
      }
    >
      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onLayout={(e) => {
          view.current.height = e.nativeEvent.layout.height;
          settle();
        }}
        showsVerticalScrollIndicator={false}
        // Android 12+'s stretch overscroll takes the next touch while it relaxes
        // (AGENTS "No overscroll stretch").
        overScrollMode="never"
        contentContainerClassName="px-5 pb-12"
      >
        <View style={{ height: TOP_BAR_GAP }} />
        <Text accessibilityRole="header" className="text-3xl font-sans-bold leading-9 text-ink-50">
          {doc.title}
        </Text>
        <Text className="mt-3 text-base leading-6 text-ink-300">{doc.description}</Text>
        {/* Tags are tappable — they search the guides by that tag. */}
        <View className="mt-4">
          <BadgeRow
            items={doc.tags.map((tag) => ({
              value: tag,
              label: `#${tag}`,
              onPress: () => router.push({ pathname: '/explore', params: { q: tag } }),
            }))}
            tone="brand"
            bleed={SCREEN_GUTTER}
          />
        </View>
        {outline.length > 1 ? (
          <View className="mt-4">
            <OnThisPageButton onPress={() => setContents(true)} />
          </View>
        ) : null}
        <View className="h-6" />
        {/* Title and tags paint with the push. The body waits for the push to
            END, then mounts one section (up to the next `##`) a frame, so no
            single commit lays out the whole document and its tables. */}
        {pieces.map((part, i) => (
          <Deferred key={i} order={i} fallback={i === 0 ? <BodySkeleton /> : null}>
            <View onLayout={onPieceLayout(i)}>
              <DocMarkdown onLinkPress={onLinkPress}>{part}</DocMarkdown>
            </View>
          </Deferred>
        ))}
        <DocPager prev={prev} next={next} />
      </ScrollView>
      <TopicBrowser
        visible={browsing}
        onClose={() => setBrowsing(false)}
        currentId={doc.id}
        onJump={jump}
      />
      <OnThisPageSheet
        visible={contents}
        onClose={() => setContents(false)}
        headings={outline}
        onJump={jump}
      />
    </Screen>
  );
};

const DocDetail = () => {
  const { id, section } = useLocalSearchParams<{ id: string; section?: string }>();
  const { locale } = useI18n();
  const doc = typeof id === 'string' ? getDocById(locale, id) : null;
  if (!doc) return <Redirect href="/explore" />;
  // Keyed by language too: a switch re-lays the body out from scratch.
  return (
    <GuidePage
      key={`${locale}:${doc.id}`}
      doc={doc}
      section={typeof section === 'string' ? section : undefined}
    />
  );
};

export default DocDetail;
