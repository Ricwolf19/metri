import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, View, type ScrollView, type TextInput } from 'react-native';

import { XIcon } from '@/components/icons';
import { Input, ScrollArea } from '@/components/ui';
import {
  CARD_TITLE,
  CONTROL_FONT_SCALE,
  HINT_TEXT,
  LABEL_TEXT,
  LEAD_TEXT,
  META_TEXT,
} from '@/components/ui/typography';
import { useT, type TranslationKey } from '@/i18n';
import { useDebounced } from '@/lib/useDebounced';
import { useFocusAfterOpen } from '@/lib/useFocusAfterOpen';
import { useTheme } from '@/theme/theme-context';
import { PRESS_RIPPLE } from '@/theme/tokens';

import { KIND_ICON } from './catalog';
import {
  hitKey,
  spotlightSearch,
  spotlightSuggestions,
  type SpotlightGroupKey,
  type SpotlightHit,
  type SpotlightKind,
  type SpotlightSources,
} from './search';

/** How long typing rests before the list follows it: each key never re-ranks five lists. */
const SEARCH_DEBOUNCE_MS = 130;

const GROUP_KEY: Record<SpotlightGroupKey, TranslationKey> = {
  recent: 'spotlight.recent',
  actions: 'spotlight.actions',
  screens: 'spotlight.screens',
  exercises: 'spotlight.exercises',
  guides: 'spotlight.guides',
  calculators: 'spotlight.calculators',
};

const KIND_KEY: Record<SpotlightKind, TranslationKey> = {
  action: 'spotlight.kindAction',
  screen: 'spotlight.kindScreen',
  exercise: 'spotlight.kindExercise',
  guide: 'spotlight.kindGuide',
  calculator: 'spotlight.kindCalculator',
};

const RIPPLE = { color: PRESS_RIPPLE };

/** One result: its glyph, its name and, under it, what kind of thing it is. */
const SpotlightRow = ({ hit, onPress }: { hit: SpotlightHit; onPress: () => void }) => {
  const t = useT();
  const { brand, muted } = useTheme();
  const Icon = hit.icon ?? KIND_ICON[hit.kind];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      android_ripple={RIPPLE}
      className="min-h-12 flex-row items-center gap-3 rounded-field px-2 py-2 active:bg-ink-800"
    >
      <View className="h-9 w-9 items-center justify-center rounded-full bg-ink-800">
        <Icon color={hit.kind === 'action' ? brand : muted} size={17} />
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className={CARD_TITLE}>
          {hit.title}
        </Text>
        <Text numberOfLines={1} className={META_TEXT}>
          {t(KIND_KEY[hit.kind])}
        </Text>
      </View>
    </Pressable>
  );
};

type Props = {
  /** The sheet is up: the field takes focus a beat after it opens. */
  visible: boolean;
  sources: SpotlightSources;
  /** The last picks, newest first (`hitKey`s). */
  recent: readonly string[];
  onPick: (hit: SpotlightHit) => void;
};

/**
 * The spotlight's body, an Obsidian-style command palette: a plain list of rows
 * — the quick actions first, then screens, exercises, guides and calculators,
 * under small headers — and the search field at the BOTTOM, riding the keyboard
 * with the sheet (`<Sheet fill>`), in the thumb's reach. Nothing typed, it offers
 * the last picks and the quick actions. Typing re-ranks after a short rest
 * (`SEARCH_DEBOUNCE_MS`); the field's x clears it, and the keyboard's search key
 * opens the first result for what the field holds NOW, never the debounced list
 * (a quick "squ" + Search opened a hit for "s"). A tap on a row keeps working
 * with the keyboard up.
 */
export const SpotlightPalette = ({ visible, sources, recent, onPick }: Props) => {
  const t = useT();
  const { muted } = useTheme();
  const inputRef = useRef<TextInput>(null);
  const listRef = useRef<ScrollView>(null);
  // Inside the sheet's Modal `autoFocus` would fire before Android shows it.
  useFocusAfterOpen(inputRef, visible);
  const [text, setText] = useState('');
  // The first letter and a clear land at once; the rest after a pause in the typing.
  const query = useDebounced(text, SEARCH_DEBOUNCE_MS);
  // A new list starts at its top.
  useEffect(() => {
    listRef.current?.scrollTo({ y: 0, animated: false });
  }, [query]);

  const typed = query.trim() !== '';
  const groups = useMemo(
    () => (typed ? spotlightSearch(query, sources) : spotlightSuggestions(sources, recent)),
    [typed, query, sources, recent],
  );
  const clear = () => {
    setText('');
    inputRef.current?.focus();
  };
  // The search key reads the field, not the list: within the debounce the list
  // still answers an older query ("s" while the field says "squ").
  const submit = () => {
    if (text.trim() === '') return;
    const first = spotlightSearch(text, sources)[0]?.hits[0];
    if (first) onPick(first);
  };

  return (
    <View className="flex-1">
      <ScrollArea ref={listRef} inSheet beforeFooter className="flex-1">
        {typed && groups.length === 0 ? (
          <Text className={`py-8 text-center ${LEAD_TEXT}`}>{t('spotlight.empty')}</Text>
        ) : (
          groups.map((group) => (
            <View key={group.key} className="mb-3">
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                className={`mb-1 px-2 ${LABEL_TEXT}`}
              >
                {t(GROUP_KEY[group.key])}
              </Text>
              {group.hits.map((hit) => (
                <SpotlightRow key={hitKey(hit)} hit={hit} onPress={() => onPick(hit)} />
              ))}
            </View>
          ))
        )}
        {typed ? null : <Text className={`mt-2 px-2 ${HINT_TEXT}`}>{t('spotlight.hint')}</Text>}
      </ScrollArea>
      <View className="border-t border-ink-800 px-5 pb-2 pt-3">
        <Input
          ref={inputRef}
          value={text}
          onChangeText={setText}
          search={t('spotlight.placeholder')}
          autoCapitalize="none"
          autoCorrect={false}
          onSubmitEditing={submit}
          rightSlot={
            text ? (
              <Pressable
                onPress={clear}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t('spotlight.clear')}
                className="ml-2 h-7 w-7 items-center justify-center rounded-full bg-ink-800"
              >
                <XIcon color={muted} size={14} />
              </Pressable>
            ) : null
          }
        />
      </View>
    </View>
  );
};
