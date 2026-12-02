import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { useOpenKey } from '@/components/form';
import { CheckIcon, XIcon } from '@/components/icons';
import { EmptyState, Input, ScrollArea, Sheet } from '@/components/ui';
import { CONTROL_FONT_SCALE, ITEM_TITLE, LEAD_TEXT, META_TEXT } from '@/components/ui/typography';
import { useT } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { useDebounced } from '@/lib/useDebounced';
import { useTheme } from '@/theme/theme-context';

import { foodTitle } from '../food-log';
import type { Food } from '../foods';
import { lookupQuery, type MealTextItem } from '../meal-text';

/** The search re-filters after this pause in the typing, as the add sheet's does. */
const SEARCH_DEBOUNCE_MS = 150;
/** Enough to find it; a longer list is a sign to type another word. */
const MAX_RESULTS = 30;

type Props = {
  /** The draft to pick a food for; null closes the sheet. */
  item: MealTextItem | null;
  /** The parser's search (`useMealTextCatalog`). */
  search: (query: string) => readonly Food[];
  onClose: () => void;
  onPick: (food: Food) => void;
};

/**
 * The food for one draft of a described meal: its words, a search that opens on them, and the
 * foods it finds — the draft's match and its alternatives first, the match checked. A pick closes
 * it. Full height at one stop, so the list never resizes the sheet under the finger.
 */
export const FoodMatchSheet = ({ item, onClose, ...props }: Props) => {
  const t = useT();
  const openKey = useOpenKey(item != null);
  // The last draft stays drawn while the close plays.
  const [shown, setShown] = useState(item);
  if (item && item !== shown) setShown(item);
  return (
    <Sheet
      visible={item != null}
      onClose={onClose}
      title={t('mealText.pickTitle')}
      snapPoints={['100%']}
      fill
    >
      {shown ? <MatchList key={openKey} item={shown} onClose={onClose} {...props} /> : null}
    </Sheet>
  );
};

const MatchList = ({
  item,
  search,
  onClose,
  onPick,
}: Omit<Props, 'item'> & { item: MealTextItem }) => {
  const t = useT();
  const { brand, muted } = useTheme();
  const [query, setQuery] = useState(item.query);
  const settled = useDebounced(query.trim(), SEARCH_DEBOUNCE_MS);
  const current = item.kind === 'matched' ? item.food : null;

  const foods = useMemo(() => {
    const found = settled ? search(lookupQuery(settled)) : [];
    // On the draft's own words its match and alternatives lead, in the parser's order.
    const lead =
      item.kind === 'matched' && settled === item.query ? [item.food, ...item.alternatives] : [];
    return [...lead, ...found]
      .filter((f, i, all) => all.findIndex((g) => g.id === f.id) === i)
      .slice(0, MAX_RESULTS);
  }, [settled, search, item]);

  return (
    <View style={{ flex: 1 }}>
      <View className="px-5 pb-3">
        <Text className={`mb-3 ${LEAD_TEXT}`}>{t('mealText.pickFor', { text: item.text })}</Text>
        <Input
          value={query}
          onChangeText={setQuery}
          search={t('foodLog.search')}
          autoCorrect={false}
          maxLength={40}
          rightSlot={
            query ? (
              <Pressable
                onPress={() => setQuery('')}
                hitSlop={12}
                accessibilityRole="button"
                accessibilityLabel={t('foodLog.clearSearch')}
              >
                <XIcon color={muted} size={18} />
              </Pressable>
            ) : undefined
          }
        />
      </View>
      <ScrollArea inSheet className="flex-1">
        {foods.length ? (
          foods.map((food) => {
            const title = foodTitle(food.name);
            const chosen = food.id === current?.id;
            return (
              <Pressable
                key={food.id}
                onPress={() => {
                  if (!chosen) {
                    haptic('tick');
                    onPick(food);
                  }
                  onClose();
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: chosen }}
                className="min-h-11 flex-row items-center rounded-field px-3 py-3 active:bg-ink-700"
              >
                <View className="min-w-0 flex-1 pr-3">
                  <Text className={ITEM_TITLE}>
                    {title.variant ? `${title.name} (${title.variant})` : title.name}
                    {food.source === 'custom' ? ` · ${t('diary.mine')}` : ''}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={CONTROL_FONT_SCALE}
                    className={`mt-0.5 ${META_TEXT}`}
                  >
                    {t('mealText.per100', { n: Math.round(food.kcal) })}
                  </Text>
                </View>
                {chosen ? <CheckIcon color={brand} size={18} /> : null}
              </Pressable>
            );
          })
        ) : settled ? (
          <EmptyState hint={t('mealText.pickNone')} />
        ) : null}
      </ScrollArea>
    </View>
  );
};
