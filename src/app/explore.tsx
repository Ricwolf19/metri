import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { BookIcon, DumbbellIcon, HelpIcon, ListIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import {
  GridTile,
  IconButton,
  Input,
  Screen,
  SectionLabel,
  SegmentedControl,
  type Tile,
} from '@/components/ui';
import { CALC_CONTENT } from '@/features/calculators/content';
import { CALC_META, calcShortTitle } from '@/features/calculators/registry';
import type { CalcId } from '@/features/calculators/types';
import { getDocs, searchDocs, type DocSection } from '@/features/docs';
import { docsByCategory } from '@/features/docs/catalog';
import { DocRow } from '@/features/docs/DocRow';
import { useReadDocs } from '@/features/docs/read-marks';
import { TopicBrowser } from '@/features/docs/TopicBrowser';
import { KnowledgeCheckCard } from '@/features/explore/KnowledgeCheckCard';
import { QuickAnswersCard } from '@/features/explore/QuickAnswersCard';
import { CATEGORY_LABEL, TOOL_GROUPS } from '@/features/explore/topics';
import { useI18n, useT } from '@/i18n';
import { fold } from '@/lib/text';
import { tokenHex } from '@/theme/tokens';

/** The browse glyph, as strong as the bar's back chevron. */
const BAR_GLYPH = tokenHex('--ink-100');

type Shelf = 'guides' | 'tools';

/** One line of the virtualized page: whatever sits between two others. */
type Row =
  | { kind: 'intro'; key: string }
  | { kind: 'label'; key: string; label: string; first: boolean }
  | { kind: 'doc'; key: string; doc: DocSection; index: number; count: number }
  | { kind: 'tiles'; key: string; tiles: Tile[] }
  | { kind: 'empty'; key: string };

/** Tiles two to a line, as the grid drew them. */
const tileRows = (key: string, tiles: Tile[]): Row[] =>
  Array.from({ length: Math.ceil(tiles.length / 2) }, (_, i) => ({
    kind: 'tiles' as const,
    key: `${key}-${i}`,
    tiles: tiles.slice(i * 2, i * 2 + 2),
  }));

/** A section of guides: its label, then its guides as slices of one card. */
const docRows = (key: string, label: string, first: boolean, docs: DocSection[]): Row[] => [
  { kind: 'label', key: `label-${key}`, label, first },
  ...docs.map((doc, index) => ({
    kind: 'doc' as const,
    key: `doc-${doc.id}`,
    doc,
    index,
    count: docs.length,
  })),
];

/**
 * The knowledge base, split as metri.info splits it (owner's call,
 * 2026-12-01): Guides — the quick answers, the knowledge check and the
 * roadmap, then every guide under the web's docs sections, each with its
 * one-line description and a read mark — and Tools, the calculators in the
 * web's three groups with the exercise library. The search above both finds
 * anything; the bar's list glyph opens every guide as a tree. A nested screen
 * since 2026-12-01, still at `/explore` so every link that names it lands.
 */
const Explore = () => {
  const t = useT();
  const { locale } = useI18n();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? '');
  const [shelf, setShelf] = useState<Shelf>('guides');
  const [browsing, setBrowsing] = useState(false);
  const read = useReadDocs();

  // Adopt an incoming ?q= (doc tag taps) even after first mount.
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setQuery(q ?? '');
  }

  const docs = useMemo(() => getDocs(locale), [locale]);

  // Tiles keep their identity across renders (the search re-renders this
  // screen per keystroke), so the memoised `GridTile` actually skips.
  const { calcTile, libraryTile, answersTile } = useMemo(() => {
    const iconOf = new Map(CALC_META.map((m) => [m.id, m.icon]));
    const calcTiles = new Map<CalcId, Tile>(
      CALC_META.map((m) => [
        m.id,
        {
          id: `calc-${m.id}`,
          title: calcShortTitle(m.id, locale),
          href: { pathname: '/calculators/[id]', params: { id: m.id } },
          icon: iconOf.get(m.id) ?? BookIcon,
        },
      ]),
    );
    // The exercise library is consultable knowledge, so it lives here too.
    const library: Tile = {
      id: 'exercise-library',
      title: t('exercise.library'),
      href: '/training/exercises',
      icon: DumbbellIcon,
    };
    // The quick answers' own card heads the guides; a search finds them as a tile.
    const answers: Tile = { id: 'faq', title: t('faq.title'), href: '/faq', icon: HelpIcon };
    return {
      // Every id passed in is a CALC_META id; the fallback only keeps the type honest.
      calcTile: (id: CalcId): Tile => calcTiles.get(id) ?? library,
      libraryTile: library,
      answersTile: answers,
    };
  }, [locale, t]);

  // Accents folded, as `searchDocs` folds the guides: "proteina" finds "Proteína".
  const needle = fold(query.trim());

  const rows = useMemo<Row[]>(() => {
    if (needle) {
      const guides = searchDocs(docs, needle);
      const tools = [
        ...[answersTile, libraryTile].filter((tile) => fold(tile.title).includes(needle)),
        ...CALC_META.filter((m) => fold(CALC_CONTENT[m.id][locale].h1).includes(needle)).map((m) =>
          calcTile(m.id),
        ),
      ];
      if (!guides.length && !tools.length) return [{ kind: 'empty', key: 'empty' }];
      return [
        ...(guides.length ? docRows('results', t('explore.tabGuides'), true, guides) : []),
        ...(tools.length
          ? [
              {
                kind: 'label' as const,
                key: 'label-tools',
                label: t('explore.tabTools'),
                first: !guides.length,
              },
              ...tileRows('tools', tools),
            ]
          : []),
      ];
    }
    if (shelf === 'tools') {
      return TOOL_GROUPS.flatMap((group, i) => [
        { kind: 'label' as const, key: `label-${group.key}`, label: t(group.key), first: i === 0 },
        ...tileRows(group.key, [
          ...(group.key === 'explore.groupTraining' ? [libraryTile] : []),
          ...group.calcs.map(calcTile),
        ]),
      ]);
    }
    return [
      { kind: 'intro', key: 'intro' },
      ...docsByCategory(docs).flatMap(({ category, docs: guides }) =>
        docRows(category, t(CATEGORY_LABEL[category]), false, guides),
      ),
    ];
  }, [needle, shelf, docs, locale, t, calcTile, libraryTile, answersTile]);

  const renderRow = ({ item }: { item: Row }) => {
    switch (item.kind) {
      case 'intro':
        return (
          <View className="mt-5 gap-3">
            <QuickAnswersCard />
            <KnowledgeCheckCard />
          </View>
        );
      case 'label':
        return <SectionLabel label={item.label} className={item.first ? 'mt-5' : 'mt-7'} />;
      case 'doc':
        return (
          <DocRow
            doc={item.doc}
            index={item.index}
            count={item.count}
            read={read.has(item.doc.id)}
          />
        );
      case 'tiles':
        return (
          <View className="mb-3 flex-row justify-between">
            {item.tiles.map((tile) => (
              <GridTile key={tile.id} tile={tile} />
            ))}
          </View>
        );
      case 'empty':
        return (
          <Text className="mt-10 text-center text-sm text-ink-400">{t('explore.noResults')}</Text>
        );
    }
  };

  return (
    // The search and the split stay put under the bar, so the room above them
    // does too (`pt-2`: TOP_BAR_GAP); the list scrolls beneath them.
    <Screen
      contentClassName="px-5 pt-2"
      header={
        <TopBar
          showBack
          title={t('explore.title')}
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
      <Input
        value={query}
        onChangeText={setQuery}
        search={t('explore.searchPh')}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {needle ? null : (
        <View className="mt-3">
          <SegmentedControl<Shelf>
            segments={[
              { value: 'guides', label: t('explore.tabGuides') },
              { value: 'tools', label: t('explore.tabTools') },
            ]}
            value={shelf}
            onChange={setShelf}
          />
        </View>
      )}
      <FlashList
        data={rows}
        renderItem={renderRow}
        keyExtractor={(row) => row.key}
        getItemType={(row) => row.kind}
        extraData={read}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        // Android 12+'s stretch overscroll takes the next touch while it relaxes
        // (AGENTS "No overscroll stretch").
        overScrollMode="never"
        contentContainerStyle={{ paddingBottom: 48 }}
      />
      <TopicBrowser visible={browsing} onClose={() => setBrowsing(false)} />
    </Screen>
  );
};

export default Explore;
