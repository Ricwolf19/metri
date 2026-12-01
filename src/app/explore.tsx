import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { BookIcon, DumbbellIcon, HelpIcon } from '@/components/icons';
import { TopBar } from '@/components/TopBar';
import { Deferred, FadeInUp, GridTile, Input, Screen, type Tile } from '@/components/ui';
import { CALC_CONTENT } from '@/features/calculators/content';
import { CALC_META, calcShortTitle } from '@/features/calculators/registry';
import type { CalcId } from '@/features/calculators/types';
import { getDocs, searchDocs, type DocSection } from '@/features/docs';
import { KnowledgeCheckCard } from '@/features/explore/KnowledgeCheckCard';
import { QuickAnswersCard } from '@/features/explore/QuickAnswersCard';
import { TOPICS } from '@/features/explore/topics';
import { useI18n, useT } from '@/i18n';

const SectionHeader = ({ text }: { text: string }) => (
  <Text className="mb-3 mt-7 text-base font-sans-semibold text-ink-100">{text}</Text>
);

/**
 * The knowledge base — every calculator and guide in one place, sectioned by
 * theme so related tools and reading sit together instead of two endless
 * lists, with the quick answers as its first entry. A nested screen since
 * 2026-12-01 (owner's call: four tabs for the daily work, this one tap away
 * from the book in every tab's header), still at `/explore` so every link and
 * redirect that names it lands. Its search stays put under the bar and the
 * topics scroll beneath it.
 */
const Explore = () => {
  const t = useT();
  const { locale } = useI18n();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [query, setQuery] = useState(q ?? '');

  // Adopt an incoming ?q= (doc tag taps) even after first mount.
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setQuery(q ?? '');
  }

  const docs = useMemo(() => getDocs(locale), [locale]);
  const iconOf = useMemo(() => new Map(CALC_META.map((m) => [m.id, m.icon])), []);

  // Tiles keep their identity across renders (the search re-renders this
  // screen per keystroke), so the memoised `GridTile` actually skips.
  const { calcTile, docTile, libraryTile, answersTile } = useMemo(() => {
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
    const docTiles = new Map<string, Tile>(
      docs.map((doc) => [
        doc.id,
        {
          id: `doc-${doc.id}`,
          title: doc.title,
          href: { pathname: '/docs/[id]', params: { id: doc.id } },
          icon: BookIcon,
          isDoc: true,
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
    // The quick answers' own card heads the page; a search finds them as a tile.
    const answers: Tile = { id: 'faq', title: t('faq.title'), href: '/faq', icon: HelpIcon };
    // Every id passed in comes from the same CALC_META / docs these maps were
    // built from; the fallback only keeps the type honest.
    return {
      calcTile: (id: CalcId): Tile => calcTiles.get(id) ?? library,
      docTile: (doc: DocSection): Tile => docTiles.get(doc.id) ?? library,
      libraryTile: library,
      answersTile: answers,
    };
  }, [docs, iconOf, locale, t]);

  const needle = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!needle) return null;
    const named = [answersTile, libraryTile].filter((tile) =>
      tile.title.toLowerCase().includes(needle),
    );
    const calcMatches = CALC_META.filter((m) =>
      CALC_CONTENT[m.id][locale].h1.toLowerCase().includes(needle),
    ).map((m) => calcTile(m.id));
    const docMatches = searchDocs(docs, needle).map(docTile);
    return [...named, ...calcMatches, ...docMatches];
  }, [needle, locale, docs, calcTile, docTile, libraryTile, answersTile]);

  return (
    // The search stays put under the bar, so the room above it does too (`pt-2`: TOP_BAR_GAP).
    <Screen contentClassName="px-5 pt-2" header={<TopBar showBack title={t('explore.title')} />}>
      <Input
        value={query}
        onChangeText={setQuery}
        search={t('explore.searchPh')}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        // Android 12+'s stretch overscroll takes the next touch while it relaxes
        // (AGENTS "No overscroll stretch").
        overScrollMode="never"
        contentContainerClassName="pb-12"
      >
        {results ? (
          results.length ? (
            <View className="mt-5 flex-row flex-wrap justify-between gap-y-3">
              {results.map((tile) => (
                <GridTile key={tile.id} tile={tile} />
              ))}
            </View>
          ) : (
            <Text className="mt-10 text-center text-sm text-ink-400">{t('explore.noResults')}</Text>
          )
        ) : (
          <>
            <View className="mt-5 gap-3">
              <QuickAnswersCard />
              <KnowledgeCheckCard />
            </View>
            {TOPICS.map((topic, i) => {
              const tiles: Tile[] = [
                ...(topic.key === 'explore.groupTraining' ? [libraryTile] : []),
                ...topic.calcs.map(calcTile),
                ...topic.docCategories.flatMap((cat) =>
                  docs.filter((d) => d.category === cat).map(docTile),
                ),
              ];
              if (!tiles.length) return null;
              const block = (
                <FadeInUp delay={i * 50}>
                  <SectionHeader text={t(topic.key)} />
                  <View className="flex-row flex-wrap justify-between gap-y-3">
                    {tiles.map((tile) => (
                      <GridTile key={tile.id} tile={tile} />
                    ))}
                  </View>
                </FadeInUp>
              );
              // Sixty-odd tiles: the topics below the fold mount after the transition.
              return i < 2 ? (
                <View key={topic.key}>{block}</View>
              ) : (
                <Deferred key={topic.key} order={i - 2}>
                  {block}
                </Deferred>
              );
            })}
          </>
        )}
      </ScrollView>
    </Screen>
  );
};

export default Explore;
